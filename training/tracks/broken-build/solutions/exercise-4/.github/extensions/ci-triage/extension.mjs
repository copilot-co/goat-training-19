// ci-triage: a dynamic workflow for GOAT.
// Programmed steps fetch the evidence, two agents diagnose in parallel, one agent verifies,
// and a final step posts one comment on the pull request.
// Guardrails (Exercise 4): only allowlisted gh commands can run, the default is a dry run, and
// posting waits at a checkpoint until a person resumes the run.
import { execFile } from "node:child_process";
import { defineWorkflow, joinSession } from "@github/copilot-sdk/extension";

const MAX_LOG_CHARS = 20000;

// Every gh command this workflow may run. Anything else is refused before it starts.
const ALLOWED_GH = new Set(["pr view", "pr diff", "pr comment", "run list", "run view"]);

function gh(args, signal) {
  const command = args.slice(0, 2).join(" ");
  if (!ALLOWED_GH.has(command)) {
    return Promise.reject(new Error(`gh ${command} is not on the ci-triage allowlist`));
  }
  return new Promise((resolve, reject) => {
    execFile("gh", args, { signal, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`gh ${args.join(" ")} failed: ${stderr || err.message}`));
      else resolve(stdout);
    });
  });
}

const findingSchema = {
  type: "object",
  required: ["summary", "evidence"],
  properties: {
    summary: { type: "string" },
    evidence: { type: "array", items: { type: "string" } },
  },
};

const verdictSchema = {
  type: "object",
  required: ["cause", "confidence", "evidence", "nextStep"],
  properties: {
    cause: { type: "string" },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    evidence: { type: "array", items: { type: "string" } },
    nextStep: { type: "string" },
  },
};

const ciTriage = defineWorkflow({
  meta: {
    name: "ci-triage",
    description:
      "Triage a failed GOAT pull request: fetch CI logs and the diff, diagnose in parallel, " +
      "verify, then draft one comment. args: { pr: number, publish?: boolean }. " +
      "With publish true, the run pauses for approval before it posts.",
    phases: [
      { title: "Collect", detail: "Fetch the failed CI log and the pull request diff" },
      { title: "Diagnose", detail: "Log and diff agents work in parallel" },
      { title: "Verify", detail: "One agent checks the findings against each other" },
      { title: "Publish", detail: "Dry run by default; posting waits for approval" },
    ],
    argsSchema: {
      type: "object",
      required: ["pr"],
      properties: { pr: { type: "integer" }, publish: { type: "boolean" } },
    },
  },
  run: async (ctx) => {
    const pr = Number(ctx.args.pr);
    if (!Number.isInteger(pr) || pr <= 0) {
      throw new Error("args.pr must be a pull request number");
    }

    ctx.phase("Collect");
    const evidence = await ctx.step(`collect-pr-${pr}-v1`, async () => {
      const info = JSON.parse(
        await gh(["pr", "view", String(pr), "--json", "title,headRefName,url"], ctx.signal),
      );
      const runs = JSON.parse(
        await gh(
          ["run", "list", "--workflow", "CI", "--branch", info.headRefName, "--status", "failure",
            "--limit", "1", "--json", "databaseId,url"],
          ctx.signal,
        ),
      );
      if (runs.length === 0) {
        return { ...info, runUrl: null, log: "", diff: "" };
      }
      const log = await gh(["run", "view", String(runs[0].databaseId), "--log-failed"], ctx.signal);
      const diff = await gh(["pr", "diff", String(pr)], ctx.signal);
      return {
        ...info,
        runUrl: runs[0].url,
        log: log.slice(-MAX_LOG_CHARS),
        diff: diff.slice(0, MAX_LOG_CHARS),
      };
    });

    if (!evidence.runUrl) {
      ctx.log(`No failed CI run found for PR #${pr}. Nothing to triage.`);
      return { pr, status: "no-failed-run" };
    }
    ctx.log(`Triaging ${evidence.url} using ${evidence.runUrl}`);

    ctx.phase("Diagnose");
    const [logFinding, diffFinding] = await ctx.parallel([
      () =>
        ctx.agent(
          `You are the CI log investigator for GOAT. Read this failed CI log and report the ` +
            `failing step and the exact error lines (file, line, error code). Do not guess causes ` +
            `beyond what the log shows.\n\nLOG:\n${evidence.log}`,
          { label: "log-investigator", schema: findingSchema },
        ),
      () =>
        ctx.agent(
          `You are the diff investigator for GOAT. Read this pull request diff ` +
            `("${evidence.title}") and list the changes that could break other modules, such as ` +
            `renamed or removed fields and changed types.\n\nDIFF:\n${evidence.diff}`,
          { label: "diff-investigator", schema: findingSchema },
        ),
    ]);

    if (logFinding === null && diffFinding === null) {
      throw new Error("Both investigators failed. Check the run progress for details.");
    }

    ctx.phase("Verify");
    const verdict = await ctx.agent(
      `You are the verifier. Combine these two findings about GOAT PR #${pr} into one qualified ` +
        `cause. Only keep claims that both the log and the diff support, and lower your ` +
        `confidence if they disagree or one is missing. Recommend one next step that fixes the ` +
        `cause; never suggest hiding the error (for example // @ts-ignore or using a field that ` +
        `changes the meaning, such as a subtotal instead of a total).\n\n` +
        `LOG FINDING:\n${JSON.stringify(logFinding)}\n\nDIFF FINDING:\n${JSON.stringify(diffFinding)}`,
      { label: "verifier", schema: verdictSchema },
    );
    if (verdict === null) {
      throw new Error("The verifier did not return a verdict.");
    }

    ctx.phase("Publish");
    const body = [
      `### ci-triage for #${pr}`,
      "",
      "**Evidence**",
      ...verdict.evidence.map((line) => `- ${line}`),
      "",
      `**Qualified cause** (${verdict.confidence} confidence): ${verdict.cause}`,
      "",
      `**Next step**: ${verdict.nextStep}`,
      "",
      `_Failed run: ${evidence.runUrl}_`,
    ].join("\n");

    if (ctx.args.publish !== true) {
      ctx.log("Dry run: the comment was not posted. Run again with publish true to post it.");
      return { pr, status: "draft", body };
    }

    ctx.log(`Draft comment for PR #${pr}:\n${body}`);
    ctx.log("Paused for approval. Review the draft, then resume this run to post it.");
    await ctx.pause(`approve-comment-pr-${pr}`);

    await ctx.step(`publish-pr-${pr}-v1`, async () => {
      await gh(["pr", "comment", String(pr), "--body", body], ctx.signal);
      return { posted: true };
    });

    return { pr, status: "posted", verdict };
  },
});

await joinSession({ workflows: [ciTriage] });

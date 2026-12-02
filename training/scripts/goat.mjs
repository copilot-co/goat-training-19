#!/usr/bin/env node
// GOAT exercise tool. Reads tracks/<id>/track.json and acts on a learner's goat-app checkout.
//
//   node scripts/goat.mjs list
//   node scripts/goat.mjs validate [track]
//   node scripts/goat.mjs setup <track> [--local] [--skip-requires] [--app <path>] [--branch <name>]
//   node scripts/goat.mjs catch-up <track> <n> [--app <path>]
//   node scripts/goat.mjs fix <track> [--app <path>]
//
// --skip-requires is for maintainers validating a track before goat-app has what it requires.
// The goat-app checkout is found from --app, then GOAT_APP_DIR, then the current directory.
// No dependencies beyond Node 20, git, and (for setup without --local) the GitHub CLI.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TRACKS = path.join(ROOT, "tracks");
const SHARED_SKILLS = path.join(ROOT, "shared", "skills");

function fail(message) {
  console.error(message);
  process.exit(1);
}

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], ...opts }).trim();
}

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--local") flags.local = true;
    else if (arg === "--skip-requires") flags.skipRequires = true;
    else if (arg === "--app") flags.app = argv[++i];
    else if (arg === "--branch") {
      flags.branch = argv[++i];
      if (!flags.branch || flags.branch.startsWith("--")) fail("The --branch option needs a branch name.");
    }
    else if (arg.startsWith("--")) fail(`Unknown option: ${arg}`);
    else positional.push(arg);
  }
  return { positional, flags };
}

// ---------- manifests ----------

export function trackIds() {
  return JSON.parse(fs.readFileSync(path.join(TRACKS, "index.json"), "utf8")).tracks.map((t) => t.id);
}

export function loadTrack(id) {
  const file = path.join(TRACKS, id, "track.json");
  if (!fs.existsSync(file)) fail(`Unknown track "${id}". Tracks: ${trackIds().join(", ")}`);
  const manifest = JSON.parse(fs.readFileSync(file, "utf8"));
  return { manifest, dir: path.dirname(file) };
}

// Validates the subset of JSON Schema that track.schema.json uses.
function checkSchema(value, schema, where, errors) {
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${where}: ${JSON.stringify(value)} is not one of ${schema.enum.join(", ")}`);
    return;
  }
  const type = schema.type;
  const actual = Array.isArray(value) ? "array" : Number.isInteger(value) ? "integer" : typeof value;
  if (type && !(type === actual || (type === "number" && actual === "integer"))) {
    errors.push(`${where}: expected ${type}, found ${actual}`);
    return;
  }
  if (type === "string" && schema.pattern && !new RegExp(schema.pattern).test(value)) {
    errors.push(`${where}: "${value}" does not match ${schema.pattern}`);
  }
  if (type === "integer") {
    if (schema.minimum !== undefined && value < schema.minimum) errors.push(`${where}: below ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) errors.push(`${where}: above ${schema.maximum}`);
  }
  if (type === "array") {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${where}: needs at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${where}: allows at most ${schema.maxItems} items`);
    if (schema.items) value.forEach((item, i) => checkSchema(item, schema.items, `${where}[${i}]`, errors));
  }
  if (type === "object") {
    for (const key of schema.required ?? []) {
      if (!(key in value)) errors.push(`${where}: missing "${key}"`);
    }
    for (const [key, child] of Object.entries(value)) {
      const sub = schema.properties?.[key];
      if (!sub) {
        if (schema.additionalProperties === false) errors.push(`${where}: unexpected "${key}"`);
        continue;
      }
      checkSchema(child, sub, `${where}.${key}`, errors);
    }
  }
}

export function validateTrack(id) {
  const errors = [];
  const { manifest, dir } = loadTrack(id);
  const schema = JSON.parse(fs.readFileSync(path.join(TRACKS, "track.schema.json"), "utf8"));
  checkSchema(manifest, schema, id, errors);
  if (errors.length) return errors;

  const mustExist = (rel, label) => {
    if (!fs.existsSync(path.join(dir, rel))) errors.push(`${id}: ${label} not found: ${rel}`);
  };
  if (manifest.id !== id) errors.push(`${id}: id "${manifest.id}" does not match its folder`);
  mustExist(manifest.readme ?? "README.md", "readme");
  manifest.exercises.forEach((ex, i) => {
    if (ex.n !== i + 1) errors.push(`${id}: exercise ${i + 1} is numbered ${ex.n}`);
    mustExist(ex.guide, `exercise ${ex.n} guide`);
    mustExist(ex.solution, `exercise ${ex.n} solution`);
    for (const skill of ex.sharedSkills ?? []) {
      if (!fs.existsSync(path.join(SHARED_SKILLS, skill, "SKILL.md"))) {
        errors.push(`${id}: exercise ${ex.n} shared skill not found: ${skill}`);
      }
    }
    for (const rel of ex.remove ?? []) {
      if (path.isAbsolute(rel) || rel.split(/[\\/]/).includes("..")) {
        errors.push(`${id}: exercise ${ex.n} remove path must stay inside the app: ${rel}`);
      }
    }
  });
  let sawBranch = false;
  for (const step of manifest.scenario) {
    mustExist(step.from, `${step.type} source`);
    if (sawBranch) errors.push(`${id}: ${step.type} comes after branch-pr; branch-pr must be last`);
    if (step.type === "branch-pr") {
      sawBranch = true;
      for (const key of ["branch", "title", "body", "commit"]) {
        if (!step[key]) errors.push(`${id}: branch-pr needs "${key}"`);
      }
      if (step.body) mustExist(step.body, "pull request body");
    }
    if ((step.type === "overlay" || step.type === "assets") && !step.commit) {
      errors.push(`${id}: ${step.type} needs "commit"`);
    }
  }
  if (manifest.fix) {
    mustExist(manifest.fix.from, "fix");
    if (manifest.fix.onto === "branch-pr" && !sawBranch) errors.push(`${id}: fix targets branch-pr but there is none`);
  }
  return errors;
}

// ---------- goat-app checkout ----------

function resolveApp(flagPath) {
  const dir = path.resolve(flagPath ?? process.env.GOAT_APP_DIR ?? process.cwd());
  if (!fs.existsSync(dir)) fail(`goat-app directory not found: ${dir}`);
  let top;
  try {
    top = run("git", ["-C", dir, "rev-parse", "--show-toplevel"]);
  } catch {
    top = "";
  }
  if (!top || !fs.existsSync(path.join(top, "src", "orders", "orders.ts"))) {
    fail(`${dir} is not a goat-app checkout.\nRun this from your goat-app clone, set GOAT_APP_DIR, or pass --app <path>.`);
  }
  if (fs.realpathSync(top) === fs.realpathSync(ROOT)) {
    fail("Point this at your goat-app checkout, not the exercises repository.");
  }
  return top;
}

function hasReactStorefront(app) {
  const candidates = [path.join(app, "package.json")];
  for (const entry of fs.readdirSync(app, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") {
      candidates.push(path.join(app, entry.name, "package.json"));
    }
  }
  return candidates.some((file) => {
    if (!fs.existsSync(file)) return false;
    const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
    return Boolean(pkg.dependencies?.react ?? pkg.devDependencies?.react);
  });
}

export function missingRequirements(manifest, app) {
  const checks = { "react-storefront": hasReactStorefront };
  return (manifest.goatApp.requires ?? []).filter((req) => !checks[req](app));
}

function copyTree(src, dest, exclude = []) {
  fs.cpSync(src, dest, {
    recursive: true,
    filter: (file) => {
      const rel = path.relative(src, file);
      if (!rel) return true;
      return !exclude.some((pattern) =>
        pattern.endsWith("/")
          ? rel.split(path.sep).includes(pattern.slice(0, -1))
          : path.basename(rel) === pattern,
      );
    },
  });
}

function assertClean(app) {
  if (run("git", ["-C", app, "status", "--porcelain"])) {
    fail("Commit or stash your changes first so the scenario starts from a clean tree.");
  }
}

function commitAll(app, message) {
  run("git", ["-C", app, "add", "-A"]);
  run("git", ["-C", app, "commit", "-q", "-m", message]);
}

function parseIssue(file) {
  const text = fs.readFileSync(file, "utf8");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) fail(`${file}: needs front matter with a title`);
  const meta = {};
  for (const line of match[1].split("\n")) {
    const [key, ...rest] = line.split(":");
    if (key.trim()) meta[key.trim()] = rest.join(":").trim();
  }
  const labels = (meta.labels ?? "").replace(/^\[|\]$/g, "").split(",").map((s) => s.trim()).filter(Boolean);
  return { title: meta.title, labels, body: match[2].trim() };
}

// ---------- commands ----------

function cmdList() {
  for (const id of trackIds()) {
    const { manifest } = loadTrack(id);
    console.log(`${id.padEnd(22)} ${manifest.summary}`);
  }
}

function cmdValidate(id) {
  const ids = id ? [id] : trackIds();
  const folders = fs.readdirSync(TRACKS, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  const errors = folders.filter((f) => !trackIds().includes(f)).map((f) => `tracks/${f} is not listed in tracks/index.json`);
  for (const track of ids) errors.push(...validateTrack(track));
  if (errors.length) fail(errors.join("\n"));
  console.log(`Valid: ${ids.join(", ")}`);
}

function cmdSetup(id, flags) {
  const { manifest, dir } = loadTrack(id);
  const app = resolveApp(flags.app);
  const missing = flags.skipRequires ? [] : missingRequirements(manifest, app);
  if (missing.length) fail(`The ${id} track needs goat-app with: ${missing.join(", ")}. Update your copy from ${manifest.goatApp.repo}.`);
  assertClean(app);
  const remote = !flags.local;

  if (remote) {
    for (const label of manifest.labels ?? []) {
      run("gh", ["label", "create", label.name, "--color", label.color, "--description", label.description ?? "", "--force"], { cwd: app });
    }
  }

  let pushedMain = false;
  const pushMain = () => {
    if (remote && !pushedMain) {
      run("git", ["-C", app, "push", "-q", "origin", "HEAD"]);
      pushedMain = true;
    }
  };

  for (const step of manifest.scenario) {
    const src = path.join(dir, step.from);
    if (step.type === "overlay" || step.type === "assets") {
      const dest = path.join(app, step.to ?? "");
      copyTree(src, dest);
      commitAll(app, step.commit);
      console.log(`${step.type}: ${step.from} -> ${path.relative(app, dest) || "."}`);
      pushedMain = false;
    } else if (step.type === "issues") {
      const files = fs.readdirSync(src).filter((f) => f.endsWith(".md")).sort();
      if (!remote) {
        console.log(`issues: skipped ${files.length} issues (--local). They are in ${path.relative(ROOT, src)}.`);
        continue;
      }
      for (const file of files) {
        const issue = parseIssue(path.join(src, file));
        const bodyFile = path.join(os.tmpdir(), `goat-issue-${process.pid}.md`);
        fs.writeFileSync(bodyFile, issue.body);
        const args = ["issue", "create", "--title", issue.title, "--body-file", bodyFile];
        for (const label of issue.labels) args.push("--label", label);
        console.log(run("gh", args, { cwd: app }));
        fs.rmSync(bodyFile);
      }
    } else if (step.type === "branch-pr") {
      pushMain();
      const base = run("git", ["-C", app, "rev-parse", "--abbrev-ref", "HEAD"]);
      const branch = flags.branch ?? step.branch;
      if (!branch) fail("The --branch option needs a branch name.");
      run("git", ["-C", app, "switch", "-q", "-c", branch]);
      copyTree(src, app);
      commitAll(app, step.commit);
      if (!remote) {
        console.log(`branch-pr: created ${branch} locally. You are on that branch.`);
        continue;
      }
      run("git", ["-C", app, "push", "-q", "-u", "origin", branch]);
      const url = run("gh", ["pr", "create", "--base", base, "--head", branch, "--title", step.title, "--body-file", path.join(dir, step.body)], { cwd: app });
      console.log(`branch-pr: opened ${url}`);
      run("git", ["-C", app, "switch", "-q", base]);
    }
  }
  pushMain();
  console.log(`\nThe ${manifest.title} track is set up in ${app}. Next: ${manifest.exercises[0].guide}`);
}

function cmdCatchUp(id, n, flags) {
  const { manifest, dir } = loadTrack(id);
  const target = Number(n);
  if (!Number.isInteger(target) || target < 1 || target > 5) fail("Usage: goat.mjs catch-up <track> <exercise 1-5>");
  const app = resolveApp(flags.app);
  const exclude = manifest.catchUp?.exclude ?? ["README.md"];
  for (const ex of manifest.exercises.slice(0, target)) {
    console.log(`Applying ${id} ${ex.solution}`);
    copyTree(path.join(dir, ex.solution), app, exclude);
    for (const skill of ex.sharedSkills ?? []) {
      console.log(`Installing shared skill ${skill}`);
      copyTree(path.join(SHARED_SKILLS, skill), path.join(app, ".github", "skills", skill));
    }
    for (const rel of ex.remove ?? []) {
      console.log(`Removing ${rel}`);
      fs.rmSync(path.join(app, rel), { recursive: true, force: true });
    }
  }
  console.log(`\nDone. In ${app}, review with 'git status', then commit and push.`);
}

function cmdFix(id, flags) {
  const { manifest, dir } = loadTrack(id);
  if (!manifest.fix) fail(`The ${id} track has no reference fix.`);
  const app = resolveApp(flags.app);
  copyTree(path.join(dir, manifest.fix.from), app);
  console.log(`Copied the ${id} reference fix into ${app}. Run 'npm run check', then commit.`);
}

const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [command, ...rest] = process.argv.slice(2);
  const { positional, flags } = parseArgs(rest);
  switch (command) {
    case "list":
      cmdList();
      break;
    case "validate":
      cmdValidate(positional[0]);
      break;
    case "setup":
      if (!positional[0]) fail("Usage: goat.mjs setup <track> [--local] [--skip-requires] [--app <path>] [--branch <name>]");
      cmdSetup(positional[0], flags);
      break;
    case "catch-up":
      cmdCatchUp(positional[0], positional[1], flags);
      break;
    case "fix":
      cmdFix(positional[0], flags);
      break;
    default:
      fail("Usage: goat.mjs <list | validate | setup | catch-up | fix> ...\nSee the comment at the top of scripts/goat.mjs.");
  }
}

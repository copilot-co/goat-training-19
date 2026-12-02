# API contract: eSIM activation

Shared contract between the backend and storefront sessions. Agree on this before either side builds.

## POST /api/esim/activations

Request:

```json
{ "customerId": "c-1", "sku": "GOAT-X1-128", "planId": "goat-plus" }
```

Response `201`:

```json
{
  "id": "ESIM-1",
  "customerId": "c-1",
  "sku": "GOAT-X1-128",
  "planId": "goat-plus",
  "status": "pending",
  "activationCode": "LPA:1$esim.goat.example$GOAT-ESIM-1"
}
```

Errors:

| Status | When |
|---|---|
| 400 | Missing `customerId`, phone is not eSIM capable, or plan is not compatible with the phone |
| 404 | Unknown `sku` or `planId` |

## GET /api/esim/activations/:id

Returns the activation above, or `404` if it does not exist.

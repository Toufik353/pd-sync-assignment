# Pipedrive Data Synchronization Assignment

## Overview

This project synchronizes person data from `inputData.json` with Pipedrive using the field mappings defined in `mappings.json`.

The sync flow is:

1. Read the input data.
2. Build the Pipedrive person payload using `mappings.json`.
3. Find the field mapped to `name`.
4. Search Pipedrive for an existing person with that name.
5. Update the existing person if found.
6. Create a new person if no match is found.
7. Return the synchronized Pipedrive person.

The mapping is handled dynamically, so the sync logic does not depend on fixed input field names.

---

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root:

```env
PIPEDRIVE_API_KEY=your_api_key
PIPEDRIVE_COMPANY_DOMAIN=your_company_domain
```

Build and run:

```bash
npm run build
npm start
```

---

## Edge Cases Handled

### 1. Missing name mapping

The person is searched in Pipedrive using the input field mapped to `name`.

If `mappings.json` does not contain a mapping for `name`, the sync cannot reliably identify the person.

**How it is handled:**  
The code checks for the `name` mapping before making any API request. If it is missing, the sync stops with a clear error.

```ts
if (!nameMapping) {
  throw new Error("Name mapping is missing");
}
```

### 2. Missing or empty mapped input value

A mapping may point to a field that is not present in `inputData.json`, or the value may be `null` or empty.

For example, a mapping could point to:

```text
phoneNumber.mobile
```

even when that field is not available in the input data.

**How it is handled:**  
Invalid or missing values are skipped while building the Pipedrive payload. The remaining valid fields are still synchronized.

```ts
if (
  value === undefined ||
  value === null ||
  value === ""
) {
  continue;
}
```

### 3. Pipedrive API errors

The Pipedrive API can fail because of invalid credentials, rate limiting, or another unsuccessful request.

**How it is handled:**  
Each API response is checked before its data is used. Authentication and rate-limit errors are handled separately, while other unsuccessful requests return a meaningful error with the HTTP status.

```ts
if (searchResponse.status === 401) {
  throw new Error("Invalid Pipedrive API key");
}

if (searchResponse.status === 429) {
  throw new Error("Pipedrive API rate limit exceeded");
}

if (!searchResponse.ok) {
  throw new Error(
    `Failed to search person: ${searchResponse.status}`
  );
}
```

---

## Tech Used

- TypeScript
- Node.js
- Pipedrive REST API
- dotenv

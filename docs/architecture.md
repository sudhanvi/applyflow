# Architecture

ApplyFlow is intentionally a small Gmail extension plus a spreadsheet. There is no standalone dashboard.

## Data flow

1. Chrome extension obtains Google OAuth token with `chrome.identity`.
2. Gmail API scans a bounded initial set of recent messages.
3. The extension stores the Gmail `historyId` checkpoint and uses Gmail History API for incremental changes.
4. Messages are deduplicated by Gmail message ID and grouped by thread ID.
5. Candidate text is sent to the ApplyFlow FastAPI service for structured AI classification.
6. High-confidence events update the matching application row and append an event-history row.
7. Ambiguous events or application matches are appended with Review Required = TRUE and must not overwrite a confident status.

## Matching policy

Prefer Gmail thread ID, then company + position. Do not merge different roles at the same company. If two candidate applications have similar evidence, mark the event for review.

## Privacy boundaries

- Gmail access is read-only.
- Do not download attachments or persist full message bodies in the first version.
- API keys stay on the backend.
- Use minimum necessary message content for classification.
- Add backend authentication and tenant-level isolation before hosting for multiple users.

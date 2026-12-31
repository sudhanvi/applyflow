# Architecture

ApplyFlow is a small Gmail extension plus a spreadsheet. There is no separate dashboard.

1. Chrome obtains a Google OAuth token using chrome.identity.
2. Gmail API scans a bounded initial set of recent messages.
3. Gmail History API provides incremental message additions; Chrome alarms run periodic sync while Chrome is active.
4. Messages are deduplicated by Gmail message ID and grouped by thread ID.
5. Candidate content is sent to the FastAPI classifier.
6. High-confidence events update the relevant application row and append a row to Email History.
7. Ambiguous classifications must be reviewed rather than silently changing a confident status.

Match by Gmail thread first, then company + role. Never merge two roles at the same company. Gmail access is read-only; do not download attachments or persist message bodies in the MVP. API keys stay on the backend. Add authentication, tenant isolation and HTTPS before public hosting.

# Google Cloud setup

1. Create a Google Cloud project.
2. Enable Gmail API and Google Sheets API.
3. Configure the OAuth consent screen; add test users while in testing mode.
4. Create an OAuth client for a Chrome Extension and set the extension ID after loading an unpacked build.
5. Copy the client ID into `extension/public/manifest.json` under `oauth2.client_id`.
6. Keep scopes `https://www.googleapis.com/auth/gmail.readonly` and `https://www.googleapis.com/auth/spreadsheets`.
7. Run the backend locally, then configure its URL in the extension Options.
8. Connect Sheets from Options to create the ApplyFlow workbook.

The Gmail scope is read-only. The extension never sends or modifies messages.

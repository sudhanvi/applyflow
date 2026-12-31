# Google Cloud setup

1. Create a Google Cloud project.
2. Enable Gmail API and Google Sheets API.
3. Configure the OAuth consent screen. Add test users while the app is in testing.
4. Create an OAuth client ID for a Chrome Extension and set the extension ID after loading an unpacked build.
5. Paste the client ID into `extension/public/manifest.json` at `oauth2.client_id`.
6. Keep these scopes:
   - `https://www.googleapis.com/auth/gmail.readonly`
   - `https://www.googleapis.com/auth/spreadsheets`
7. Run the backend locally and configure its URL in extension Options.
8. Connect Sheets from extension Options; this creates a spreadsheet named ApplyFlow Applications.

The Gmail scope is read-only. The extension does not send email or modify messages.

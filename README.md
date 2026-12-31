# ApplyFlow

A lightweight, Gmail-powered application tracker that keeps a Google Sheet up to date for jobs, internships, PhD programmes, research assistantships and postdoctoral roles.

## How it works

1. Connect Gmail using Google OAuth.
2. Create an ApplyFlow spreadsheet in Google Sheets.
3. The Chrome extension periodically checks Gmail while Chrome is running.
4. Candidate messages are sent to a FastAPI service for AI classification.
5. The tracker updates one application row and appends every event to an Email History tab.

There is no separate dashboard. Google Sheets is the user's tracker and source of truth.

## Architecture

- **Chrome extension:** Manifest V3, TypeScript, React and Vite.
- **Gmail:** Read-only Gmail API access; periodic sync via Chrome alarms and Gmail History API.
- **AI service:** FastAPI + OpenAI structured output. API credentials remain on the backend.
- **Spreadsheet:** Google Sheets API; export to Excel using Google Sheets' File → Download → Microsoft Excel option.

## Requirements

- Node.js 20+
- Python 3.11+
- Google Cloud project with Gmail API and Google Sheets API enabled
- Chrome OAuth client ID for the extension
- OpenAI API key

## Backend setup

```bash
cd backend
python -m venv .venv
# Windows: .venv\\Scripts\\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set OPENAI_API_KEY in backend/.env
uvicorn app.main:app --reload --port 8000
```

Health check: http://localhost:8000/health

## Extension setup

1. In Google Cloud Console, enable Gmail API and Google Sheets API.
2. Create an OAuth client for a Chrome Extension and enter its client ID in `extension/public/manifest.json`.
3. Install dependencies and build:

```bash
cd extension
npm install
npm run build
```

4. Open `chrome://extensions`, enable Developer mode and select **Load unpacked**. Choose `extension/dist`.
5. Open extension options, configure the backend URL (for local development: `http://localhost:8000`) and connect Google Sheets.

The extension requests only Gmail read access and Sheets access. It does not send, delete, label or modify Gmail messages.

## Spreadsheet tabs

### Applications

Company, Position, Type, Country, Applied Date, Current Status, Interview Date, Last Email Date, Deadline, Contact, Gmail Thread, Notes, Updated At.

### Email History

Event Date, Company, Position, Event, Previous Status, New Status, Email Subject, Sender, Gmail Thread, Confidence, Review Required, Evidence Summary.

## Status and event model

Application statuses include Applied, Under Review, Assessment, Interview, Offer Received, Accepted, Declined, Rejected, Withdrawn, Closed and Needs Review. Events are append-only so status changes never erase recruitment history. An offer is not considered accepted unless an acceptance signal is detected.

## Important behaviour and limitations

- Periodic sync runs while Chrome is available; browser/device shutdown pauses it.
- Gmail History API is used after the initial bounded scan. Expired history checkpoints fall back to a bounded recent scan.
- Ambiguous classifications or matches should be reviewed rather than silently changing a record.
- The first MVP does not download attachments or store full email bodies.
- Email text is sent to the configured AI backend for classification. Do not enable this unless you are comfortable with that processing.
- Before public deployment, add user authentication, tenant isolation, HTTPS, rate limiting and production-grade secret management.

## Privacy

- Gmail scope is read-only.
- Sheets scope is used to create and update the user's tracker.
- Never commit API keys, OAuth secrets, access tokens or real applicant email content.
- Users can disconnect the extension by revoking Google access and deleting the local extension data and spreadsheet.

## Project status

Initial MVP scaffold. Configure Google OAuth and the AI backend before loading the extension.

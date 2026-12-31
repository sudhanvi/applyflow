import type { GmailMessage } from "./types";

const GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me";
const SHEETS = "https://sheets.googleapis.com/v4/spreadsheets";

export async function googleFetch(url: string, token: string, init: RequestInit = {}) {
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init.headers || {}) }
  });
  if (!response.ok) throw new Error(`Google API error ${response.status}: ${await response.text()}`);
  return response.status === 204 ? null : response.json();
}

function decodeBase64Url(value: string): string {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function collectParts(payload: any, out: { text: string[]; attachments: boolean }) {
  if (!payload) return;
  if (payload.filename) out.attachments = true;
  const data = payload.body?.data;
  if (data && (payload.mimeType === "text/plain" || payload.mimeType === "text/html")) {
    const decoded = decodeBase64Url(data);
    out.text.push(payload.mimeType === "text/html" ? decoded.replace(/<[^>]*>/g, " ") : decoded);
  }
  for (const part of payload.parts || []) collectParts(part, out);
}

export async function getMessage(token: string, id: string): Promise<GmailMessage> {
  const msg = await googleFetch(`${GMAIL}/messages/${id}?format=full`, token);
  const headers = msg.payload?.headers || [];
  const header = (name: string) => headers.find((h: any) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";
  const parsed = { text: [] as string[], attachments: false };
  collectParts(msg.payload, parsed);
  return {
    id: msg.id,
    threadId: msg.threadId,
    subject: header("Subject"),
    sender: header("From"),
    date: header("Date"),
    snippet: msg.snippet || "",
    body: parsed.text.join("\n").slice(0, 20000),
    hasAttachments: parsed.attachments
  };
}

export async function listRecentMessages(token: string, maxResults = 50): Promise<{ ids: string[]; historyId: string }> {
  const data = await googleFetch(`${GMAIL}/messages?q=(application OR interview OR recruitment OR hiring OR careers OR position OR phd OR admission)&maxResults=${maxResults}`, token);
  const profile = await googleFetch(`${GMAIL}/profile`, token);
  return { ids: (data.messages || []).map((m: any) => m.id), historyId: profile.historyId };
}

export async function listHistoryMessages(token: string, startHistoryId: string): Promise<{ ids: string[]; historyId: string }> {
  const data = await googleFetch(`${GMAIL}/history?startHistoryId=${startHistoryId}&historyTypes=messageAdded&maxResults=100`, token);
  const ids = new Set<string>();
  for (const item of data.history || []) for (const m of item.messagesAdded || []) ids.add(m.message.id);
  return { ids: [...ids], historyId: data.historyId || startHistoryId };
}

export async function createTracker(token: string): Promise<string> {
  const data = await googleFetch(SHEETS, token, {
    method: "POST",
    body: JSON.stringify({
      properties: { title: "ApplyFlow Applications" },
      sheets: [{ properties: { title: "Applications" } }, { properties: { title: "Email History" } }]
    })
  });
  const spreadsheetId = data.spreadsheetId as string;
  const appHeaders = [["Company", "Position", "Type", "Country", "Applied Date", "Current Status", "Interview Date", "Last Email Date", "Deadline", "Contact", "Gmail Thread", "Notes", "Updated At"]];
  const eventHeaders = [["Event Date", "Company", "Position", "Event", "Previous Status", "New Status", "Email Subject", "Sender", "Gmail Thread", "Confidence", "Review Required", "Evidence Summary"]];
  await googleFetch(`${SHEETS}/${spreadsheetId}/values:batchUpdate`, token, {
    method: "POST",
    body: JSON.stringify({ valueInputOption: "RAW", data: [
      { range: "'Applications'!A1", values: appHeaders },
      { range: "'Email History'!A1", values: eventHeaders }
    ] })
  });
  return spreadsheetId;
}

export async function appendRows(token: string, spreadsheetId: string, range: string, values: (string | number | boolean)[][]) {
  if (!values.length) return;
  await googleFetch(`${SHEETS}/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`, token, {
    method: "POST", body: JSON.stringify({ values })
  });
}

export async function readRows(token: string, spreadsheetId: string, range: string): Promise<any[][]> {
  const data = await googleFetch(`${SHEETS}/${spreadsheetId}/values/${encodeURIComponent(range)}`, token);
  return data.values || [];
}

export async function updateCellRow(token: string, spreadsheetId: string, row: number, values: any[]) {
  await googleFetch(`${SHEETS}/${spreadsheetId}/values/'Applications'!A${row}:M${row}?valueInputOption=USER_ENTERED`, token, {
    method: "PUT", body: JSON.stringify({ values: [values] })
  });
}

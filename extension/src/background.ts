import { appendRows, createTracker, getMessage, listHistoryMessages, listRecentMessages, readRows, updateCellRow } from "./google";
import type { Classification, GmailMessage } from "./types";

const ALARM = "applyflow-sync";
const DEFAULT_BACKEND = "http://localhost:8000";
const SYNC_MINUTES = 5;

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM, { periodInMinutes: SYNC_MINUTES });
});

chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === ALARM) void syncNow();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "SYNC_NOW") {
    syncNow().then(() => sendResponse({ ok: true })).catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
  if (message.type === "CONNECT_SHEETS") {
    connectSheets().then(spreadsheetId => sendResponse({ ok: true, spreadsheetId })).catch(e => sendResponse({ ok: false, error: String(e) }));
    return true;
  }
});

async function getToken(interactive = false): Promise<string> {
  return new Promise((resolve, reject) => chrome.identity.getAuthToken({ interactive }, token => {
    if (chrome.runtime.lastError || !token) reject(new Error(chrome.runtime.lastError?.message || "Google sign-in required"));
    else resolve(token);
  }));
}

async function connectSheets() {
  const token = await getToken(true);
  const spreadsheetId = await createTracker(token);
  await chrome.storage.local.set({ spreadsheetId, lastHistoryId: null });
  return spreadsheetId;
}

async function classify(message: GmailMessage): Promise<Classification> {
  const { backendUrl = DEFAULT_BACKEND } = await chrome.storage.local.get("backendUrl");
  const response = await fetch(`${backendUrl.replace(/\/$/, "")}/v1/classify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      subject: message.subject, sender: message.sender, date: message.date,
      snippet: message.snippet, body: message.body, thread_id: message.threadId,
      has_attachments: message.hasAttachments
    })
  });
  if (!response.ok) throw new Error(`Classifier returned ${response.status}`);
  return response.json();
}

function applicationKey(c: Classification) {
  return `${(c.company || "").toLowerCase().trim()}::${(c.position || "").toLowerCase().trim()}`;
}

async function processMessage(token: string, id: string, spreadsheetId: string) {
  const { processedMessageIds = [] } = await chrome.storage.local.get("processedMessageIds");
  if (processedMessageIds.includes(id)) return;
  const message = await getMessage(token, id);
  const c = await classify(message);
  if (!c.is_application_related) {
    await remember(id);
    return;
  }

  const rows = await readRows(token, spreadsheetId, "'Applications'!A:M");
  const key = applicationKey(c);
  const foundIndex = rows.findIndex((row: any[], i: number) => i > 0 &&
    `${String(row[0] || "").toLowerCase().trim()}::${String(row[1] || "").toLowerCase().trim()}` === key);
  const previous = foundIndex >= 1 ? String(rows[foundIndex][5] || "") : "";
  const uncertain = c.review_required || c.confidence < 0.78 || !c.company || !c.position;
  const status = uncertain ? (previous || "Needs Review") : c.status;
  const appliedDate = foundIndex >= 1 ? rows[foundIndex][4] : (c.event_type === "APPLICATION_RECEIVED" ? (c.event_date || message.date) : "");
  const values = [
    c.company || "Needs review", c.position || "Needs review", c.application_type || "Other",
    c.country || "", appliedDate || "", status, c.interview_date || (foundIndex >= 1 ? rows[foundIndex][6] : ""),
    message.date, c.deadline || (foundIndex >= 1 ? rows[foundIndex][8] : ""), c.contact || "",
    message.threadId, c.evidence_summary || "", new Date().toISOString()
  ];
  if (foundIndex >= 1) await updateCellRow(token, spreadsheetId, foundIndex + 1, values);
  else await appendRows(token, spreadsheetId, "'Applications'!A:M", [values]);

  await appendRows(token, spreadsheetId, "'Email History'!A:L", [[
    c.event_date || message.date, c.company || "", c.position || "", c.event_type,
    previous, status, message.subject, message.sender, message.threadId,
    c.confidence, uncertain, c.evidence_summary || ""
  ]]);
  await remember(id);
}

async function remember(id: string) {
  const { processedMessageIds = [] } = await chrome.storage.local.get("processedMessageIds");
  const next = [...processedMessageIds, id].slice(-5000);
  await chrome.storage.local.set({ processedMessageIds: next });
}

let syncing = false;
async function syncNow() {
  if (syncing) return;
  syncing = true;
  try {
    const { spreadsheetId, lastHistoryId } = await chrome.storage.local.get(["spreadsheetId", "lastHistoryId"]);
    if (!spreadsheetId) throw new Error("Connect Google Sheets in Options first");
    const token = await getToken(false);
    let result: { ids: string[]; historyId: string };
    if (!lastHistoryId) {
      result = await listRecentMessages(token, 50);
    } else {
      try {
        result = await listHistoryMessages(token, lastHistoryId);
      } catch {
        result = await listRecentMessages(token, 50);
      }
    }
    for (const id of result.ids) {
      try { await processMessage(token, id, spreadsheetId); }
      catch (error) { console.warn("ApplyFlow skipped a message after processing error", id, error); }
    }
    await chrome.storage.local.set({ lastHistoryId: result.historyId, lastSyncAt: new Date().toISOString() });
  } finally {
    syncing = false;
  }
}

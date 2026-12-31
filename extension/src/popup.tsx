import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function Popup() {
  const [state, setState] = useState({ spreadsheetId: "", lastSyncAt: "", backendUrl: "http://localhost:8000" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { chrome.storage.local.get(["spreadsheetId", "lastSyncAt", "backendUrl"]).then(v => setState(s => ({ ...s, ...v }))); }, []);

  const sync = async () => {
    setBusy(true); setMessage("Checking Gmail…");
    chrome.runtime.sendMessage({ type: "SYNC_NOW" }, (r: any) => {
      setBusy(false); setMessage(r?.ok ? "Sync completed." : (r?.error || "Sync failed."));
      chrome.storage.local.get(["lastSyncAt"]).then(v => setState(s => ({ ...s, ...v })));
    });
  };
  return <main>
    <header><div className="mark">A</div><div><h1>ApplyFlow</h1><p>Gmail → Google Sheets</p></div></header>
    <section className="status"><span className={state.spreadsheetId ? "dot on" : "dot"} />{state.spreadsheetId ? "Spreadsheet connected" : "Connect a spreadsheet to begin"}</section>
    <button disabled={busy || !state.spreadsheetId} onClick={sync}>{busy ? "Syncing…" : "Sync now"}</button>
    <button className="secondary" onClick={() => chrome.runtime.openOptionsPage()}>Settings & connection</button>
    <p className="meta">Last sync: {state.lastSyncAt ? new Date(state.lastSyncAt).toLocaleString() : "Not yet synced"}</p>
    {message && <p className="message">{message}</p>}
    <p className="foot">Automatic checks every 5 minutes while Chrome is running.</p>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Popup />);

import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";

function Options() {
  const [backendUrl, setBackendUrl] = useState("http://localhost:8000");
  const [spreadsheetId, setSpreadsheetId] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => { chrome.storage.local.get(["backendUrl", "spreadsheetId"]).then(v => {
    if (v.backendUrl) setBackendUrl(v.backendUrl);
    if (v.spreadsheetId) setSpreadsheetId(v.spreadsheetId);
  }); }, []);
  const save = async () => { await chrome.storage.local.set({ backendUrl: backendUrl.trim() }); setMessage("Settings saved."); };
  const connect = () => {
    setMessage("Connecting to Google Sheets…");
    chrome.runtime.sendMessage({ type: "CONNECT_SHEETS" }, (r: any) => {
      if (r?.ok) { setSpreadsheetId(r.spreadsheetId); setMessage("Spreadsheet created and connected."); }
      else setMessage(r?.error || "Could not connect.");
    });
  };
  return <main className="options">
    <header><div className="mark">A</div><div><h1>ApplyFlow settings</h1><p>Connect your tracker</p></div></header>
    <label>AI backend URL<input value={backendUrl} onChange={e => setBackendUrl(e.target.value)} placeholder="http://localhost:8000" /></label>
    <button onClick={save}>Save settings</button>
    <hr />
    <h2>Google Sheets</h2>
    <p className="meta">ApplyFlow creates two tabs: Applications and Email History.</p>
    <button onClick={connect}>Connect Google Sheets</button>
    {spreadsheetId && <p className="message"><a target="_blank" rel="noreferrer" href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`}>Open your ApplyFlow spreadsheet</a></p>}
    {message && <p className="message">{message}</p>}
    <p className="foot">Gmail permission is read-only. Email text is sent to your configured AI backend for classification. Never expose your AI API key in this extension.</p>
  </main>;
}
createRoot(document.getElementById("root")!).render(<Options />);

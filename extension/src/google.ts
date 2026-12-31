import type { GmailMessage } from "./types";
const GMAIL="https://gmail.googleapis.com/gmail/v1/users/me";
const SHEETS="https://sheets.googleapis.com/v4/spreadsheets";
export async function googleFetch(url:string,token:string,init:RequestInit={}) {
 const response=await fetch(url,{...init,headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json",...(init.headers||{})}});
 if(!response.ok) throw new Error(`Google API error ${response.status}: ${await response.text()}`);
 return response.status===204?null:response.json();
}
function decodeBase64Url(value:string){const binary=atob(value.replace(/-/g,"+").replace(/_/g,"/"));return new TextDecoder().decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));}
function collectParts(payload:any,out:{text:string[];attachments:boolean}) {
 if(!payload)return;if(payload.filename)out.attachments=true;
 const data=payload.body?.data;
 if(data&&(payload.mimeType==="text/plain"||payload.mimeType==="text/html")){const decoded=decodeBase64Url(data);out.text.push(payload.mimeType==="text/html"?decoded.replace(/<[^>]*>/g," "):decoded);}
 for(const part of payload.parts||[])collectParts(part,out);
}
export async function getMessage(token:string,id:string):Promise<GmailMessage>{
 const msg=await googleFetch(`${GMAIL}/messages/${id}?format=full`,token);const headers=msg.payload?.headers||[];
 const header=(name:string)=>headers.find((h:any)=>h.name?.toLowerCase()===name.toLowerCase())?.value||"";
 const parsed={text:[] as string[],attachments:false};collectParts(msg.payload,parsed);
 return {id:msg.id,threadId:msg.threadId,subject:header("Subject"),sender:header("From"),date:header("Date"),snippet:msg.snippet||"",body:parsed.text.join("\n").slice(0,20000),hasAttachments:parsed.attachments};
}
export async function listRecentMessages(token:string,maxResults=50):Promise<{ids:string[];historyId:string}>{
 const data=await googleFetch(`${GMAIL}/messages?q=(application OR interview OR recruitment OR hiring OR careers OR position OR phd OR admission)&maxResults=${maxResults}`,token);
 const profile=await googleFetch(`${GMAIL}/profile`,token);return {ids:(data.messages||[]).map((m:any)=>m.id),historyId:profile.historyId};
}
export async function listHistoryMessages(token:string,startHistoryId:string):Promise<{ids:string[];historyId:string}>{
 const data=await googleFetch(`${GMAIL}/history?startHistoryId=${startHistoryId}&historyTypes=messageAdded&maxResults=100`,token);
 const ids=new Set<string>();for(const item of data.history||[])for(const m of item.messagesAdded||[])ids.add(m.message.id);
 return {ids:[...ids],historyId:data.historyId||startHistoryId};
}
export async function createTracker(token:string):Promise<string>{
 const data=await googleFetch(SHEETS,token,{method:"POST",body:JSON.stringify({properties:{title:"ApplyFlow Applications"},sheets:[{properties:{title:"Applications"}},{properties:{title:"Email History"}}]})});
 const id=data.spreadsheetId as string;
 await googleFetch(`${SHEETS}/${id}/values:batchUpdate`,token,{method:"POST",body:JSON.stringify({valueInputOption:"RAW",data:[
 {range:"'Applications'!A1",values:[["Company","Position","Type","Country","Applied Date","Current Status","Interview Date","Last Email Date","Deadline","Contact","Gmail Thread","Notes","Updated At"]]},
 {range:"'Email History'!A1",values:[["Event Date","Company","Position","Event","Previous Status","New Status","Email Subject","Sender","Gmail Thread","Confidence","Review Required","Evidence Summary"]]}
 ]})});return id;
}
export async function appendRows(token:string,id:string,range:string,values:(string|number|boolean)[][]){
 if(!values.length)return;await googleFetch(`${SHEETS}/${id}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,token,{method:"POST",body:JSON.stringify({values})});
}
export async function readRows(token:string,id:string,range:string):Promise<any[][]>{const d=await googleFetch(`${SHEETS}/${id}/values/${encodeURIComponent(range)}`,token);return d.values||[];}
export async function updateCellRow(token:string,id:string,row:number,values:any[]){
 await googleFetch(`${SHEETS}/${id}/values/'Applications'!A${row}:M${row}?valueInputOption=USER_ENTERED`,token,{method:"PUT",body:JSON.stringify({values:[values]})});
}

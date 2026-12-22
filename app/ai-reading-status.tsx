"use client";
import {useEffect,useState} from "react";
import {authFetch} from "../lib/supabase-browser";
type Status={available:boolean;keySet:boolean;serverKeySet:boolean;allowed:boolean;model:string};
export default function AIReadingStatus(){
 const [status,setStatus]=useState<Status|null>(null),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 useEffect(()=>{
  let active=true;setEnabled(localStorage.getItem("cave-label-ai")==="on");
  authFetch("/api/identify-label").then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||"AI-status utilgjengelig.");if(active)setStatus(d)}).catch(e=>{if(active)setMessage(e.message)});
  return()=>{active=false};
 },[]);
 async function test(){
  setBusy(true);setMessage("Tester et faktisk AI-bildekall …");
  try{
   const c=document.createElement("canvas");c.width=640;c.height=360;const ctx=c.getContext("2d")!;
   ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#111";ctx.font="bold 44px sans-serif";ctx.fillText("CAVE TEST WINERY",35,100);ctx.font="36px sans-serif";ctx.fillText("TEST WINE",35,190);ctx.fillText("2020",35,275);
   const r=await authFetch("/api/identify-label",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image:c.toDataURL("image/png")})});
   const d=await r.json();if(!r.ok)throw Error((d.error||"Test mislyktes.")+(d.code?" ["+d.code+"]":""));
   if(d.method!=="vision")throw Error("Testen ga ikke et AI-svar.");
   const evidence=[d.query,d.text,d.producer,d.wine].join(" ").toLowerCase();
   if(!evidence.includes("cave")||!evidence.includes("test")||Number(d.vintage)!==2020)throw Error("API-kallet lykkes, men testetiketten ble ikke riktig lest.");
   setMessage("AI-bildelesing er bekreftet: testnavnet og 2020 ble lest."+(!enabled?" Slå på AI-lesing i Innstillinger for å bruke den på egne bilder.":""));
  }catch(e:any){setMessage(e.message||"Testen feilet.")}
  finally{setBusy(false)}
 }
 return <div className="ai-reading-status" style={{margin:"12px 0",fontSize:12}}>
 <p className="disclaimer">Lesemetode: <b>{enabled?"AI":"Vanlig tekstlesing"}</b>{status&&!status.available?" · Serveroppsett mangler eller tilgang er ikke gitt.":""}</p>
 <button className="button outline" disabled={busy||!status?.available} onClick={()=>void test()}>{busy?"Tester …":"Test AI-bildelesing"}</button>
 <small style={{display:"block",marginTop:6}}>Testen bruker ett lite, betalt API-kall.</small>
 {status&&!status.keySet&&<p className="db-error">OPENAI_API_KEY mangler i denne utrullingen. Lagre den i Production og redeploy.</p>}
 {status&&!status.serverKeySet&&<p className="db-error">Supabase-servernøkkel mangler.</p>}
 {status&&!status.allowed&&<p className="db-error">Kontoen må stå i CAVE_ALLOWED_EMAILS.</p>}
 {message&&<p className="scan-feedback" role="status">{message}</p>}
 </div>
}

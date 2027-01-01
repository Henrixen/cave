"use client";
import {useEffect,useState,useRef} from "react";
import type {Session} from "@supabase/supabase-js";
import {Wine,Lock,Delete} from "lucide-react";
import {supabaseBrowser} from "../lib/supabase-browser";
import Cave from "./cave";
import {readCellar,type CellarSnapshot} from "../lib/cellar-storage";

function Brand(){return <div className="auth-logo"><div className="brandmark"><Wine size={26}/></div><strong>cave<span>.</span></strong></div>}
function AuthFrame({children}:{children:React.ReactNode}){return <main className="auth-screen"><div className="auth-card"><Brand/>{children}<div className="auth-footer"><Lock size={16}/> Privat tilgang · Supabase</div></div></main>}
const BACKGROUND_LOCK_MS=5*60*1000;

export default function AuthGate(){
 const [session,setSession]=useState<Session|null>(null),[digits,setDigits]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[blockedUntil,setBlockedUntil]=useState(0),[now,setNow]=useState(Date.now()),[stage,setStage]=useState("Verifiserer koden …");
 const submitting=useRef(false),hiddenAt=useRef<number|null>(null),inputRef=useRef<HTMLInputElement>(null);
 const initialCellar=useRef<Promise<CellarSnapshot|null>|null>(null),lastWarm=useRef(0),loginGeneration=useRef(0);
 const blocked=Math.max(0,Math.ceil((blockedUntil-now)/1000));
 useEffect(()=>{
  const {data:{subscription}}=supabaseBrowser().auth.onAuthStateChange((event,next)=>{if(event==="SIGNED_OUT")setSession(null);if(event==="TOKEN_REFRESHED"&&next)setSession(current=>current?next:null)});
  return()=>subscription.unsubscribe();
 },[]);
 useEffect(()=>{if(!blockedUntil)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer)},[blockedUntil]);
 useEffect(()=>{if(!session&&!busy&&!blocked){inputRef.current?.focus();const now=Date.now();if(now-lastWarm.current>60000){lastWarm.current=now;void fetch('/api/pin-login',{method:'HEAD',cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(4000)}).catch(()=>{})}}},[session,busy,blocked]);
 async function lock(){
  loginGeneration.current++;
  submitting.current=true;initialCellar.current=null;setSession(null);setDigits("");setError("");setBusy(true);setStage("Låser Cave …");
  try{await supabaseBrowser().auth.signOut({scope:"local"})}catch{/* UI stays locked if the network is unavailable. */}
  finally{setBusy(false);submitting.current=false}
 }
 useEffect(()=>{
  if(!session)return;
  function visibility(){
   if(document.hidden){hiddenAt.current=Date.now();return}
   if(hiddenAt.current!==null&&Date.now()-hiddenAt.current>=BACKGROUND_LOCK_MS)void lock();
   hiddenAt.current=null;
  }
  document.addEventListener("visibilitychange",visibility);
  return()=>{document.removeEventListener("visibilitychange",visibility);hiddenAt.current=null};
 },[session?.user.id]);
 async function enter(value:string){
  if(submitting.current||blocked>0)return;
  const pin=value.replace(/\D/g,"").slice(0,4);setDigits(pin);setError("");
  if(pin.length!==4)return;
  const generation=++loginGeneration.current;
  submitting.current=true;setBusy(true);setStage("Verifiserer koden …");
  try{
   const res=await fetch("/api/pin-login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pin}),cache:"no-store",credentials:"same-origin",signal:AbortSignal.timeout(18000)});
   const result=await res.json();
   if(generation!==loginGeneration.current)return;
   if(!res.ok){
    if(res.status===429){const wait=Math.max(1,Number(res.headers.get("Retry-After"))||3600);setNow(Date.now());setBlockedUntil(Date.now()+wait*1000)}
    setError(result.error||"Innlogging mislyktes. Prøv igjen.");return;
   }
   if(!result.access_token||!result.refresh_token)throw Error("Missing session");
   // Start the authorized cellar read before waiting for setSession's user
   // lookup. An error falls back to the normal read after SDK installation.
   initialCellar.current=typeof result.user_id==='string'&&result.user_id?readCellar(result.user_id,result.access_token).catch(()=>null):null;
   setStage("Åpner kjelleren …");
   // POST has already exchanged and verified this session with Supabase and
   // checked the owner. Show it without waiting for the SDK's repeated user
   // lookup. SDK token reads wait for installation before making requests.
   const installing=supabaseBrowser().auth.setSession({access_token:result.access_token,refresh_token:result.refresh_token});
   const verified=result.session as Session|undefined;
   if(verified&&verified.user?.id===result.user_id&&verified.access_token===result.access_token&&verified.refresh_token===result.refresh_token&&Number(verified.expires_at)>Date.now()/1000+30){
    setBlockedUntil(0);setSession(verified);
   }
   const {data,error}=await installing;
   if(generation!==loginGeneration.current)return;
   if(error||!data.session)throw error||Error("Missing session");
   if(result.user_id&&data.session.user.id!==result.user_id)throw Error("Session owner mismatch");
   setBlockedUntil(0);setSession(data.session);
  }catch{if(generation!==loginGeneration.current)return;initialCellar.current=null;setSession(null);setError("Kunne ikke logge inn. Sjekk tilkoblingen og prøv igjen.")}
  finally{if(generation===loginGeneration.current){setDigits("");setBusy(false);submitting.current=false}}
 }
 if(session)return <Cave initialCellar={initialCellar.current} userId={session.user.id} email={session.user.email||""} onLogout={lock} onLock={()=>void lock()}/>;
 return <AuthFrame>
  <h1>Min vinkjeller</h1><p>Skriv inn din firesifrede kode.</p>
  <div className="pin-entry">
   <input ref={inputRef} autoFocus aria-label="Firesifret PIN" className="pin-input" type="password" inputMode="numeric" autoComplete="off" maxLength={4} pattern="[0-9]*" value={digits} disabled={busy||blocked>0} onChange={e=>void enter(e.target.value)}/>
   <div className="pin-dots" aria-hidden="true">{[0,1,2,3].map(i=><span key={i} className={i<digits.length?"filled":""}/>)}</div>
  </div>
  <div className={"pin-progress "+(busy?"is-busy":"")} role="status" aria-live="polite">{busy&&<><span className="pin-progress-spinner"/>{stage}</>}</div>
  <div className="pin-keypad" aria-label="Numerisk tastatur">
   {[1,2,3,4,5,6,7,8,9].map(n=><button type="button" key={n} aria-label={String(n)} disabled={busy||blocked>0} onClick={()=>void enter(digits+n)}>{n}</button>)}
   <span aria-hidden="true"/><button type="button" aria-label="0" disabled={busy||blocked>0} onClick={()=>void enter(digits+"0")}>0</button><button className="pin-backspace" type="button" aria-label="Slett siste siffer" disabled={busy||blocked>0||!digits} onClick={()=>void enter(digits.slice(0,-1))}><Delete size={24}/></button>
  </div>
  {blocked>0&&<div className="pin-status" role="status">Prøv igjen om {Math.ceil(blocked/60)} min.</div>}
  {error&&<p className="db-error" role="alert">{error}</p>}
 </AuthFrame>;
}

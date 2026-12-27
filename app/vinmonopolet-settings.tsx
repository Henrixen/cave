"use client";
import {useEffect,useRef,useState} from "react";
import {authFetch} from "../lib/supabase-browser";
type Info={configured:boolean;ready:boolean;count:number;sync?:{next_start:number;complete:boolean;updated_at:string}|null;error?:string};
export default function VinmonopoletSettings(){
 const [info,setInfo]=useState<Info|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 const stopped=useRef(false);
 async function refresh(){try{const r=await authFetch("/api/vinmonopolet");const data=await r.json();if(!r.ok)throw Error(data.error);setInfo(data);if(data.error)setMessage(data.error)}catch(e:any){setMessage(e.message||"Kunne ikke lese status.")}}
 useEffect(()=>{stopped.current=false;void refresh();return()=>{stopped.current=true}},[]);
 async function test(){
  setBusy(true);setMessage("Tester nøkkelen mot Vinmonopolet …");
  try{const r=await authFetch("/api/vinmonopolet?op=test",{method:"POST"}),d=await r.json();if(!r.ok)throw Error(d.error);setMessage("Tilkoblingen til Vinmonopolet er bekreftet.")}
  catch(e:any){setMessage(e.message||"Testen mislyktes.")}finally{setBusy(false)}
 }
 async function sync(){
  stopped.current=false;setBusy(true);
  try{
   while(!stopped.current){
    const r=await authFetch("/api/vinmonopolet",{method:"POST"}),d=await r.json();if(!r.ok)throw Error(d.error);
    setMessage(d.next.toLocaleString("nb-NO")+" produkter gjennomgått"+(d.total?" av "+d.total.toLocaleString("nb-NO"):"")+" …");
    if(d.complete){setMessage("Strekkodeindeksen er ferdig oppdatert.");break}
    await new Promise(resolve=>setTimeout(resolve,1600));
   }
   if(stopped.current)setMessage("Stoppet. Fremdriften er lagret – du kan fortsette senere.");
  }catch(e:any){setMessage(e.message||"Oppdatering mislyktes. Du kan fortsette senere.")}
  finally{await refresh();setBusy(false)}
 }
 return <section className="data-source-item vmp-settings"><div className="data-source-row"><span><b>Vinmonopolet</b><small>{info?.ready?info.count.toLocaleString("nb-NO")+" produkter i privat indeks":"Produktdata, flaskebilder og strekkoder"}</small></span><span className={"db-chip "+(info?.configured?"connected":"")}>{info?info.configured?"Nøkkel satt":"Ikke konfigurert":"Sjekker…"}</span></div>
 <details className="data-source-actions"><summary>Administrer Vinmonopolet</summary>
 {!info?.configured&&<p className="disclaimer">Legg VINMONOPOLET_API_KEY i Vercel.</p>}
 <button className="button outline full" disabled={busy||!info?.configured} onClick={()=>void test()}>Test tilkobling</button>
 <button className="button primary full" disabled={busy||!info?.configured||!info?.ready} onClick={()=>void sync()}>{info?.sync?.complete?"Oppdater strekkodeindeks":info?.sync?.next_start?"Fortsett strekkodeindeks":"Bygg strekkodeindeks"}</button>
 {busy&&<button className="text-link" onClick={()=>{stopped.current=true}}>Stopp etter gjeldende side</button>}
 <p className="disclaimer" role="status">{message}</p><p className="disclaimer">Indeksen hentes i porsjoner. La Innstillinger stå åpen til jobben er ferdig, eller stopp og fortsett senere.</p>
 </details></section>
}

"use client";
import {useRef,useState} from "react";
import {Camera,X,Search} from "lucide-react";
import {readLabel} from "../lib/label-reader";
import {authFetch} from "../lib/supabase-browser";
import {ExternalSearchDialog} from "./external-wine-search";
import type {WineMatch} from "./wine-data";

export default function MenuScanner({close,onImport}:{close:()=>void;onImport:(m:WineMatch)=>void}){
 const [rows,setRows]=useState<string[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[results,setResults]=useState<Record<number,WineMatch[]>>({}),[query,setQuery]=useState<string|null>(null);
 const job=useRef(0);
 async function photo(file:File){
  setBusy(true);setResults({});const id=++job.current;
  const url=URL.createObjectURL(file),img=new Image();
  try{
   await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=reject;img.src=url});
   const c=document.createElement("canvas"),scale=Math.min(1,2200/img.width,3000/img.height);c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);
   const result=await readLabel(c.toDataURL("image/jpeg",.92),setStatus,true);
   if(id!==job.current)return;
   const lines=result.text.split("\n").map(x=>x.replace(/[€£$]|\bNOK\b/gi,"").replace(/\s+\d+[.,]?\d*\s*$/,"").trim()).filter(x=>/[a-zA-ZÀ-ÿ]{3}/.test(x)&&x.length>=8&&x.length<=120);
   setRows([...new Set(lines)].slice(0,30));setStatus("Kontroller én vin per linje. Velg Søk for å se mulige treff og rating.");
  }catch{setStatus("Kunne ikke lese menyen. Prøv et skarpere bilde eller skriv inn vinene.")}
  finally{URL.revokeObjectURL(url);setBusy(false)}
 }
 async function search(i:number){
  setBusy(true);setStatus("Søker etter "+rows[i]+" …");
  try{
   const r=await authFetch("/api/wine-data?op=search&provider=auto&q="+encodeURIComponent(rows[i]));const d=await r.json();
   if(!r.ok)throw Error(d.error);
   setResults(old=>({...old,[i]:d.matches||[]}));setStatus("Mulige treff – kontroller produsent og årgang før du bruker ratingen.");
  }catch(e:any){setStatus(e.message||"Søket mislyktes.")}finally{setBusy(false)}
 }
 return <div className="overlay center" onClick={close}><section className="dialog scan-dialog" onClick={e=>e.stopPropagation()}>
 <header className="modal-header"><h2>Restaurantens vinkart</h2><button className="iconbutton" onClick={()=>{job.current++;close()}} aria-label="Lukk"><X/></button></header>
 <p>Ta et bilde av vinkartet. Kontroller navnene og søk etter vinene du vurderer.</p>
 <label className="button primary full file-button"><Camera size={20}/> Ta bilde av vinkart<input disabled={busy} type="file" accept="image/*" capture="environment" onChange={e=>{if(e.target.files?.[0])void photo(e.target.files[0])}}/></label>
 <p role="status" aria-live="polite">{status}</p>
 <label>Én vin per linje<textarea rows={5} value={rows.join("\n")} disabled={busy} placeholder="Produsent, vin, årgang" onChange={e=>{setRows(e.target.value.split("\n"));setResults({})}}/></label>
 {rows.map((row,i)=>row.trim().length>2&&<section className="menu-wine" key={i}>
 <div className="db-search-row"><b>{row}</b><button className="button outline" disabled={busy} onClick={()=>void search(i)}><Search size={16}/> Søk</button></div>
 {results[i]?.length===0&&<p>Ingen treff. Rett navnet eller prøv et kortere søk.</p>}
 {results[i]?.slice(0,3).map(m=><button className="menu-match" key={m.external.provider+m.external.id} onClick={()=>setQuery([m.producer,m.name].join(" ").slice(0,120))}><span>{m.producer} · {m.name}<small>{m.vintage||"Årgang ukjent"} · {m.external.ratingCount??"Ukjent antall"} vurderinger · {m.external.provider}</small></span><b>{m.external.rating??"Ingen rating"}</b></button>)}
 </section>)}
 <p className="disclaimer">Hvert søk bruker databasekvote. Rating tilhører et mulig databasetreff, ikke automatisk menyvinen. Ingen vin legges til kjelleren før du bekrefter den.</p>
 {query!==null&&<ExternalSearchDialog initialQuery={query} onClose={()=>setQuery(null)} onImport={onImport}/>}
 </section></div>
}

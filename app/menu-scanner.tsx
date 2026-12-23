"use client";
import {useEffect,useRef,useState} from "react";
import {Camera,ImagePlus,X,Search,Plus} from "lucide-react";
import {readWineDocument,type DocumentWine} from "../lib/read-wine-document";
import {ExternalSearchDialog} from "./external-wine-search";
import VintageChoice from "./vintage-choice";
import type {WineMatch} from "./wine-data";
import type {ScanRecord} from "../lib/scan-history";
export default function MenuScanner({close,onImport,initialImage="",kind="menu",onRecord}:{close:()=>void;onImport:(m:WineMatch,quantity?:number)=>void;initialImage?:string;kind?:"menu"|"receipt";onRecord?:(scan:ScanRecord)=>void}){
 const [rows,setRows]=useState<DocumentWine[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[selected,setSelected]=useState<number|null>(null),[image,setImage]=useState(initialImage);
 const job=useRef(0);
 useEffect(()=>{const timer=initialImage?setTimeout(()=>void read(initialImage),0):undefined;return()=>{clearTimeout(timer);job.current++}},[initialImage]);
 async function read(image:string){
  const id=++job.current;setImage(image);setBusy(true);setSelected(null);setRows([]);
  try{const wines=await readWineDocument(image,kind,m=>{if(id===job.current)setStatus(m)});if(id!==job.current)return;setRows(wines);setStatus(wines.length?"Kontroller navn og årgang. Velg deretter en vin for å hente profil og rating.":"Ingen lesbare vinlinjer. Prøv et nærbilde eller legg til en linje manuelt.")}
  catch(e:any){if(id===job.current)setStatus(e.message||"Kunne ikke lese bildet.")}
  finally{if(id===job.current)setBusy(false)}
 }
 async function photo(file:File){
  const url=URL.createObjectURL(file),img=new Image();setBusy(true);
  try{await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error("Kunne ikke åpne bildet"));img.src=url});const c=document.createElement("canvas"),scale=Math.min(1,2200/img.width,3000/img.height);c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);await read(c.toDataURL("image/jpeg",.9))}
  catch(e:any){setStatus(e.message)}finally{URL.revokeObjectURL(url);setBusy(false)}
 }
 function change(index:number,values:Partial<DocumentWine>){setRows(old=>old.map((row,i)=>i===index?{...row,...values}:row))}
 function useProfile(match:WineMatch){
  if(selected===null)return;const row=rows[selected];
  const price=kind==="receipt"&&row.currency==="NOK"&&row.unitPrice!==null?row.unitPrice:undefined;
  const quantity=kind==="receipt"&&typeof row.quantity==="number"&&Number.isInteger(row.quantity)&&row.quantity>=1&&row.quantity<=999?row.quantity:undefined;
  onRecord?.({id:crypto.randomUUID(),date:new Date().toISOString(),query:row.query,kind,mode:"in",vintage:match.vintage||0,name:match.name,producer:match.producer,type:match.type,region:match.region,country:match.country,confirmed:true});
  onImport({...match,...(price!==undefined?{price}:{})},quantity);
 }
 return <div className="overlay center" onClick={close}><section className="dialog scan-dialog document-scanner" onClick={e=>e.stopPropagation()}>
 <header className="modal-header"><h2>{kind==="receipt"?"Les kvittering":"Restaurantens vinkart"}</h2><button className="iconbutton" onClick={()=>{job.current++;close()}} aria-label="Lukk"><X/></button></header>
 <p>{kind==="receipt"?"Bildet sendes til OpenAI når AI-lesing er på. Kontroller vin, årgang, antall og pris per flaske før du bekrefter og lagrer.":"Les vinlisten og velg vinene du vil se profil og rating for."}</p>
 <div className="document-file-actions">{[{camera:true,label:"Ta bilde",Icon:Camera},{camera:false,label:"Bilder",Icon:ImagePlus}].map(({camera,label,Icon})=><label className="button outline file-button" key={label}><Icon size={18}/>{label}<input disabled={busy} type="file" accept="image/*" capture={camera?"environment":undefined} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void photo(f)}}/></label>)}</div>
 {image&&<details className="document-preview"><summary>Se bildet</summary><img src={image} alt={kind==="receipt"?"Kvitteringen som leses":"Vinlisten som leses"}/></details>}
 {status&&<p className="scan-feedback" role="status">{status}</p>}
 {rows.map((row,i)=><section className="document-wine" key={i}><label>Vin {i+1}<input maxLength={120} value={row.query} disabled={busy} placeholder="Produsent og vinnavn" onChange={e=>change(i,{query:e.target.value})}/></label><VintageChoice value={row.vintage} disabled={busy} onChange={year=>change(i,{vintage:year})}/>
 {kind==="receipt"&&<div className="receipt-fields"><label>Antall<input type="number" min={1} max={999} step={1} value={row.quantity??""} placeholder="Ikke lest" onChange={e=>change(i,{quantity:e.target.value?Number(e.target.value):null})}/></label><label>Pris per flaske<input type="number" min={0} max={1000000} step="0.01" value={row.unitPrice??""} placeholder="Ikke lest" onChange={e=>change(i,{unitPrice:e.target.value?Number(e.target.value):null})}/></label><label>Valuta<select value={row.currency} onChange={e=>change(i,{currency:e.target.value})}><option value="">Ukjent</option>{[...new Set(["NOK","EUR","USD","GBP","SEK","DKK",row.currency].filter(Boolean))].map(c=><option key={c}>{c}</option>)}</select></label></div>}
 {kind==="receipt"&&row.currency&&row.currency!=="NOK"&&<small>Beløpet er i {row.currency}. Innkjøpsprisen i Cave er i NOK og må fylles inn ved registrering.</small>}
 <button className="button primary" disabled={busy||row.query.trim().length<3||kind==="receipt"&&(row.quantity!==null&&(!Number.isInteger(row.quantity)||row.quantity<1||row.quantity>999)||row.unitPrice!==null&&(!Number.isFinite(row.unitPrice)||row.unitPrice<0||row.unitPrice>1000000))} onClick={()=>setSelected(i)}><Search size={16}/> Finn profil og rating</button></section>)}
 <button className="button outline full" disabled={busy||rows.length>=30} onClick={()=>setRows(old=>[...old,{query:"",vintage:0,quantity:null,unitPrice:null,currency:""}])}><Plus size={16}/> Legg til vinlinje</button>
 <p className="disclaimer">AI-lesing bruker ett betalt bildekall. Hvert profilsøk bruker databasekvote. Ukjente felt må kontrolleres. Kvitteringsbildet lagres ikke i skannehistorikken.</p>
 {selected!==null&&rows[selected]&&<ExternalSearchDialog vintageHint={rows[selected].vintage} initialQuery={rows[selected].query} onClose={()=>setSelected(null)} onImport={useProfile}/>}
 </section></div>
}

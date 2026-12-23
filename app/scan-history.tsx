"use client";
import {useEffect,useState} from "react";
import {Search,ChevronLeft,Wine as WineIcon,ArrowUpDown} from "lucide-react";
import {photoUrl} from "../lib/cellar-storage";
import type {ScanRecord} from "../lib/scan-history";
export function ScanPhoto({photo,alt}:{photo?:string;alt:string}){
 const [src,setSrc]=useState("");
 useEffect(()=>{let active=true;setSrc("");if(photo)photoUrl(photo).then(url=>{if(active)setSrc(url)}).catch(()=>{});return()=>{active=false}},[photo]);
 return src?<img src={src} alt={alt} loading="lazy"/>:<WineIcon size={32}/>;
}
export default function ScanHistory({records,onBack,onResume}:{records:ScanRecord[];onBack:()=>void;onResume:(record:ScanRecord)=>void}){
 const [query,setQuery]=useState(""),[filter,setFilter]=useState("Alle"),[oldest,setOldest]=useState(false);
 const types=["Alle",...new Set(records.map(r=>r.type).filter((v):v is string=>!!v))];
 const list=records.filter(r=>(filter==="Alle"||r.type===filter)&&[r.query,r.name,r.producer,r.country,r.vintage].join(" ").toLowerCase().includes(query.toLowerCase())).sort((a,b)=>oldest?a.date.localeCompare(b.date):b.date.localeCompare(a.date));
 return <div className="scan-history"><div className="scan-history-heading"><button className="iconbutton" aria-label="Tilbake til kamera" onClick={onBack}><ChevronLeft/></button><div><h3>Skanninger</h3><small>{records.length} lagrede</small></div><button className="iconbutton" aria-label={oldest?"Vis nyeste først":"Vis eldste først"} onClick={()=>setOldest(!oldest)}><ArrowUpDown/></button></div>
 <label className="search"><Search size={18}/><input aria-label="Søk i skannehistorikken" placeholder="Søk i skanninger" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 <div className="scan-history-filters">{types.map(t=><button aria-pressed={filter===t} onClick={()=>setFilter(t)} key={t}>{t}</button>)}</div>
 {!list.length&&<p className="scan-hint">{records.length?"Ingen skanninger passer søket.":"Nye etiketter og strekkoder vises her etter lesing. Skanning endrer ikke beholdningen."}</p>}
 {list.map((r,i)=><div key={r.id}>{(i===0||list[i-1].date.slice(0,10)!==r.date.slice(0,10))&&<p className="scan-date">{new Date(r.date).toLocaleDateString("nb-NO",{day:"numeric",month:"long",year:"numeric"})}</p>}<article className="scan-history-card"><div className="scan-history-photo"><ScanPhoto photo={r.photo} alt={r.name||r.query}/></div><div className="scan-history-info"><small>{r.producer||"Lest fra bildet"}</small><h3>{r.name||r.query}</h3><p>{[r.vintage||"Årgang ukjent",r.region,r.country].filter(Boolean).join(" · ")}</p><small>{r.confirmed?"Profil valgt":"Ikke bekreftet"} · {r.mode==="out"?"Ut":r.mode==="wish"?"Ønsker":"Inn"}</small></div><button className="button outline" onClick={()=>onResume(r)}>Søk og se profil</button></article></div>)}
 <p className="disclaimer">Siste 150 lesinger lagres privat i Supabase. Rating hentes når du åpner en profil. Historikken endrer ikke antall flasker.</p>
 </div>
}

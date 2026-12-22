"use client";
import {authFetch} from "../lib/supabase-browser";
import {useEffect,useState,useRef} from "react";
import {Globe,Search,ChevronRight,Check,X,RefreshCw,Wine as WineIcon} from "lucide-react";
import {providerName,type WineMatch,type Provider,type Quota,type ExternalSource} from "./wine-data";
import type {Wine} from "./data";

type Status={wineapi:boolean;winevery:boolean;vinmonopolet?:boolean;usage?:{wineapi:{used:number;limit:number};winevery:{used:number;limit:number}}|null;allowed?:boolean};
function useProviderStatus(){
 const [status,setStatus]=useState<Status|null>(null),[error,setError]=useState("");
 useEffect(()=>{let active=true;authFetch("/api/wine-data?op=status",{cache:"no-store"}).then(async r=>{const d:any=await r.json();if(!r.ok)throw Error(d.error);if(active)setStatus(d)}).catch(()=>{if(active)setError("Logg inn for å bruke eksterne databaser.")});return()=>{active=false}},[]);
 return {status,error};
}
export function DatabaseStatus(){
 const {status,error}=useProviderStatus();
 return <div className="database-status"><h3>Eksterne vindatabaser</h3>{(["wineapi","winevery"] as const).map(p=><div key={p}><span><b>{providerName(p)}</b><small>{status?.usage?.[p]?status.usage[p].used+" / "+status.usage[p].limit+(p==="wineapi"?" kall i dag (UTC)":" kreditter denne måneden"):(p==="wineapi"?"100 kall / dag":"250 kreditter / måned")}</small></span><span className={"db-chip "+(status?.[p]?"connected":"")}>{status?status[p]?"Nøkkel satt":"Ikke konfigurert":error?"Ikke tilgjengelig":"Sjekker…"}</span></div>)}<small>API-nøkler lagres sikkert på serveren. {status?.allowed===false?"Denne e-posten er ikke gitt API-tilgang i Vercel. ":""} Ingen oppslag ved lokal søking eller når en kjent flaske registreres ut.</small></div>
}
function Rating({source,vintage}:{source:ExternalSource;vintage?:number}){
 const matches=source.vintage===undefined||source.vintage===vintage;
 return <div className="external-rating">
 <div><span className="eyebrow">{providerName(source.provider)} · EKSTERN VURDERING</span>{matches&&source.rating!==undefined?<strong className="score">{source.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}{source.ratingCount!==undefined&&<small> · {source.ratingCount} vurderinger</small>}</strong>:<p>{matches?"Ingen samlet rating oppgitt.":"Rating gjelder en annen årgang."}</p>}<small>{source.vintage? "Årgang "+source.vintage:"Årgang ikke bekreftet av databasen"}</small></div>
 {matches&&!!source.critics?.length&&<div className="critic-scores">{source.critics.map((c,i)=><div key={i}><span>{c.reviewer}</span><b>{c.score}</b></div>)}</div>}
 {source.abv!==undefined&&<p><b>Alkohol:</b> {source.abv.toLocaleString("nb-NO")}%</p>}
 </div>
}
async function fetchDetail(source:ExternalSource){const r=await authFetch("/api/wine-data?op=detail&provider="+source.provider+"&id="+encodeURIComponent(source.id),{cache:"no-store"});const d:any=await r.json();if(!r.ok)throw Error(d.error||"Kunne ikke hente vinprofilen.");return d as {match:WineMatch;quota?:Quota;pending?:boolean}}
export function ExternalRating({wine}:{wine:Wine}){
 const [live,setLive]=useState<ExternalSource|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{setLive(null);setError("")},[wine.id]);
 if(!wine.external)return null;
 const source=live||wine.external;
 async function refresh(){if(!wine.external||busy)return;setBusy(true);setError("");try{const d=await fetchDetail(wine.external);setLive(d.match.external)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 return <section><h2>Ekstern rating</h2>{!live&&!source.rating&&!source.critics?.length?<p className="disclaimer">Ekstern rating hentes direkte ved behov.</p>:<Rating source={source} vintage={wine.vintage}/>}<button className="button outline full" onClick={refresh} disabled={busy}><RefreshCw size={16}/>{busy?"Henter…":"Hent oppdatert rating · 1 kall"}</button>{error&&<p className="db-error">{error}</p>}<p className="disclaimer">Separat fra din egen vurdering og regionale årgangspoeng. Eksterne data kan være ufullstendige.</p></section>
}
export function ExternalSearch({query,onQuery,onImport,autoSearch=0,hideInput=false}:{hideInput?:boolean;autoSearch?:number;query:string;onQuery:(q:string)=>void;onImport:(match:WineMatch)=>void}){
 const {status,error:statusError}=useProviderStatus();
 const [provider,setProvider]=useState<Provider|"auto">("auto"),[busy,setBusy]=useState(false),[error,setError]=useState(""),[matches,setMatches]=useState<WineMatch[]|null>(null),[picked,setPicked]=useState<WineMatch|null>(null),[details,setDetails]=useState<WineMatch|null>(null),[detailError,setDetailError]=useState(""),[pending,setPending]=useState(false),[log,setLog]=useState<{provider:Provider;error?:string;quota?:Quota}[]>([]),[searched,setSearched]=useState("");
 const [resultPage,setResultPage]=useState(1),[hasNext,setHasNext]=useState(false),[resultProvider,setResultProvider]=useState<Provider|"auto">("auto");
 const running=useRef(false);
 const available=!!status&&(provider==="auto"?status.wineapi||status.winevery||status.vinmonopolet:status[provider]);
 async function search(more=false,override?:Provider){
  if(running.current||!available||query.trim().length<2)return;
  running.current=true;setBusy(true);setError("");if(!more)setMatches(null);setPicked(null);setDetails(null);setDetailError("");setPending(false);setLog([]);setSearched(query.trim());
  const next=more?resultPage+1:1;
  try{const r=await authFetch("/api/wine-data?op=search&page="+next+"&provider="+(override||(more?resultProvider:provider))+"&q="+encodeURIComponent(query.trim()),{cache:"no-store"});const d:any=await r.json();setLog(d.attempts||[]);if(!r.ok)throw Error(d.error);setMatches(old=>more?[...(old||[]),...(d.matches||[])].filter((m,i,a)=>a.findIndex(x=>x.external.provider===m.external.provider&&x.external.id===m.external.id)===i):d.matches||[]);setResultPage(next);setHasNext(!!d.hasNext);setResultProvider(d.provider||provider)}catch(e:any){setError(e.message||"Søket mislyktes.")}finally{running.current=false;setBusy(false)}
 }
 async function choose(m:WineMatch){
  if(running.current)return;running.current=true;setBusy(true);setPicked(m);setDetails(null);setDetailError("");setPending(false);
  try{const d=await fetchDetail(m.external);setDetails({...m,...d.match,name:d.match.name||m.name,producer:d.match.producer||m.producer,external:{...m.external,...d.match.external,rating:d.match.external.rating??m.external.rating,ratingCount:d.match.external.ratingCount??m.external.ratingCount}});setPending(!!d.pending);if(d.quota)setLog(l=>[...l.filter(x=>x.provider!==d.quota!.provider),{provider:d.quota!.provider,quota:d.quota}])}catch(e:any){setDetailError(e.message||"Kunne ikke hente detaljer.")}finally{running.current=false;setBusy(false)}
 }
 const relevance=(m:WineMatch)=>{
  const norm=(x:string)=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const words=norm(searched).split(/\W+/).filter(w=>w.length>2&&!/^(19|20)\d{2}$/.test(w));
  if(/^\d+$/.test(searched))return m.external.id===searched||String(m.vintage)===searched?1:0;
  const name=norm([m.name,m.producer,m.region,m.appellation,m.country].filter(Boolean).join(" "));
  return words.reduce((score,w)=>score+(name.includes(w)?1:0),0)/Math.max(1,words.length);
 };
 const searchPanel=useRef<HTMLDivElement>(null);
 const autoDone=useRef(0);
 useEffect(()=>{if(autoSearch>0)searchPanel.current?.scrollIntoView({behavior:"smooth",block:"start"})},[autoSearch]);
 useEffect(()=>{if(autoSearch>0&&autoDone.current!==autoSearch&&available&&!running.current){autoDone.current=autoSearch;void search()}},[autoSearch,available]);
 const plausible=(matches||[]).filter(m=>relevance(m)>=.5);
 const selected=details||picked;
 return <div className="external-search" ref={searchPanel}>
 {statusError?<p className="db-error">{statusError}</p>:status&&!available?<p className="db-error">Vinsøket er ikke tilkoblet. Kontroller API-oppsettet i Innstillinger.</p>:!status?<p className="disclaimer">Sjekker tilkobling…</p>:null}
 {!hideInput&&<div className="db-search-row"><input aria-label="Eksternt vinsøk" value={query} placeholder="Produsent, vin og årgang" maxLength={120} onChange={e=>onQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();search()}}}/><button className="button primary" disabled={busy||!available||query.trim().length<2} onClick={()=>void search()}><Search size={17}/> {busy&&!picked?"Søker…":"Søk"}</button></div>}
 {busy&&!picked&&<p className="search-progress" role="status">Søker etter vin …</p>}
 {error&&<p className="db-error">{error}</p>}
 {matches&&plausible.length===0&&<p>Ingen relevante navnetreff for «{searched}». Kontroller produsent og vinnavn.</p>}
 {!!plausible.length&&!picked&&<div className="result-list"><div className="results-heading">{plausible.length} relevante navnetreff</div>{[...plausible].sort((a,b)=>relevance(b)-relevance(a)).map(m=><button className="wine-hit" key={m.external.provider+m.external.id} disabled={busy} onClick={()=>choose(m)}>
 <span className="hit-photo">{m.bottleImage?<img src={m.bottleImage} alt={m.name} loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none"}}/>:<WineIcon size={30}/>}</span>
 <span className="hit-info"><b>{m.name}</b><span>{m.producer}</span><small><strong>{m.vintage||"Årgang ukjent"}</strong> · {providerName(m.external.provider)}</small>{relevance(m)<.5&&<small>Kontroller navnet – mulig treff</small>}</span>
 <span className="hit-rating"><b>{m.external.rating!==undefined?"★ "+m.external.rating.toLocaleString("nb-NO",{maximumFractionDigits:2}):"—"}</b><small>{m.external.rating!==undefined?(m.external.ratingCount!==undefined?m.external.ratingCount+" vurderinger":"Rating"):"Ingen rating"}</small></span>
 </button>)}</div>}
 {resultProvider==="vinmonopolet"&&!picked&&matches&&<button className="button outline full" disabled={busy||!status?.wineapi&&!status?.winevery} onClick={()=>void search(false,status?.wineapi?"wineapi":"winevery")}>Finn flere viner og vurderinger</button>}
 {hasNext&&!picked&&<button className="button outline full" disabled={busy||query.trim()!==searched} onClick={()=>void search(true)}>Vis flere · ett nytt oppslag</button>}
 {selected&&<div className="db-selected">
 <button className="text-link" onClick={()=>{setPicked(null);setDetails(null);setDetailError("")}} disabled={busy}>‹ Tilbake til treff</button>
 {selected.bottleImage&&<img className="selected-bottle" src={selected.bottleImage} alt={selected.name} referrerPolicy="no-referrer"/>}<h3>{selected.name} {selected.vintage||""}</h3><p>{[selected.producer,selected.region,selected.country].filter(Boolean).join(" · ")}</p>
 {selected.external.provider==="vinmonopolet"&&<p><a href={"https://www.vinmonopolet.no/p/"+selected.external.id} target="_blank" rel="noreferrer">Se produktet hos Vinmonopolet</a></p>}
 {busy?<p>Henter vinprofil …</p>:<><Rating source={selected.external} vintage={selected.vintage}/>{!!selected.grapes?.length&&<p><b>Druer:</b> {selected.grapes.join(", ")}</p>}{!!selected.notes?.length&&<p><b>Aroma:</b> {selected.notes.join(", ")}</p>}{!!selected.food?.length&&<p><b>Mat:</b> {selected.food.join(", ")}</p>}{selected.description&&<p>{selected.description}</p>}{pending&&<p className="disclaimer">WineAPI opplyser at profilen er under berikelse. Felter kan mangle.</p>}{detailError&&<p className="db-error">{detailError} Du kan likevel bruke søketreffet.</p>}<button className="button primary full" onClick={()=>onImport(selected)}><Check size={18}/> Bruk profil og kontroller årgang</button><p className="disclaimer">Kontroller produsent, årgang og detaljer før lagring. Kun den valgte personlige kjellerposten lagres, ikke katalogen.</p></>}
 </div>}
 </div>
}
export function ExternalSearchDialog({initialQuery,onClose,onImport}:{initialQuery:string;onClose:()=>void;onImport:(m:WineMatch)=>void}){
 const [q,setQ]=useState(initialQuery);
 return <div className="overlay center" onClick={onClose}><section className="dialog scan-dialog" onClick={e=>e.stopPropagation()}><header className="modal-header"><h2>Eksternt vinsøk</h2><button className="iconbutton" onClick={onClose} aria-label="Lukk"><X/></button></header><ExternalSearch autoSearch={initialQuery.trim().length>=2?1:0} query={q} onQuery={setQ} onImport={onImport}/></section></div>
}

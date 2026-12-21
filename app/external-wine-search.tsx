"use client";
import {authFetch} from "../lib/supabase-browser";
import {useEffect,useState,useRef} from "react";
import {Globe,Search,ChevronRight,Check,X,RefreshCw} from "lucide-react";
import {providerName,type WineMatch,type Provider,type Quota,type ExternalSource} from "./wine-data";
import type {Wine} from "./data";

type Status={wineapi:boolean;winevery:boolean;usage?:{wineapi:{used:number;limit:number};winevery:{used:number;limit:number}}|null;allowed?:boolean};
function useProviderStatus(){
 const [status,setStatus]=useState<Status|null>(null),[error,setError]=useState("");
 useEffect(()=>{let active=true;authFetch("/api/wine-data?op=status",{cache:"no-store"}).then(async r=>{const d:any=await r.json();if(!r.ok)throw Error(d.error);if(active)setStatus(d)}).catch(()=>{if(active)setError("Logg inn for å bruke eksterne databaser.")});return()=>{active=false}},[]);
 return {status,error};
}
export function DatabaseStatus(){
 const {status,error}=useProviderStatus();
 return <div className="database-status"><h3>Eksterne vindatabaser</h3>{(["wineapi","winevery"] as Provider[]).map(p=><div key={p}><span><b>{providerName(p)}</b><small>{status?.usage?.[p]?status.usage[p].used+" / "+status.usage[p].limit+(p==="wineapi"?" kall i dag (UTC)":" kreditter denne måneden"):(p==="wineapi"?"100 kall / dag":"250 kreditter / måned")}</small></span><span className={"db-chip "+(status?.[p]?"connected":"")}>{status?status[p]?"Nøkkel satt":"Ikke konfigurert":error?"Ikke tilgjengelig":"Sjekker…"}</span></div>)}<small>API-nøkler lagres sikkert på serveren. {status?.allowed===false?"Denne e-posten er ikke gitt API-tilgang i Vercel. ":""} Ingen oppslag ved lokal søking eller når en kjent flaske registreres ut.</small></div>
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
 const available=!!status&&(provider==="auto"?status.wineapi||status.winevery:status[provider]);
 async function search(more=false){
  if(running.current||!available||query.trim().length<2)return;
  running.current=true;setBusy(true);setError("");if(!more)setMatches(null);setPicked(null);setDetails(null);setDetailError("");setPending(false);setLog([]);setSearched(query.trim());
  const next=more?resultPage+1:1;
  try{const r=await authFetch("/api/wine-data?op=search&page="+next+"&provider="+(more?resultProvider:provider)+"&q="+encodeURIComponent(query.trim()),{cache:"no-store"});const d:any=await r.json();setLog(d.attempts||[]);if(!r.ok)throw Error(d.error);setMatches(old=>more?[...(old||[]),...(d.matches||[])].filter((m,i,a)=>a.findIndex(x=>x.external.provider===m.external.provider&&x.external.id===m.external.id)===i):d.matches||[]);setResultPage(next);setHasNext(!!d.hasNext);setResultProvider(d.provider||provider)}catch(e:any){setError(e.message||"Søket mislyktes.")}finally{running.current=false;setBusy(false)}
 }
 async function choose(m:WineMatch){
  if(running.current)return;running.current=true;setBusy(true);setPicked(m);setDetails(null);setDetailError("");setPending(false);
  try{const d=await fetchDetail(m.external);setDetails({...m,...d.match,name:d.match.name||m.name,producer:d.match.producer||m.producer,external:{...m.external,...d.match.external,rating:d.match.external.rating??m.external.rating,ratingCount:d.match.external.ratingCount??m.external.ratingCount}});setPending(!!d.pending);if(d.quota)setLog(l=>[...l.filter(x=>x.provider!==d.quota!.provider),{provider:d.quota!.provider,quota:d.quota}])}catch(e:any){setDetailError(e.message||"Kunne ikke hente detaljer.")}finally{running.current=false;setBusy(false)}
 }
 const searchPanel=useRef<HTMLDivElement>(null);
 const autoDone=useRef(0);
 useEffect(()=>{if(autoSearch>0)searchPanel.current?.scrollIntoView({behavior:"smooth",block:"start"})},[autoSearch]);
 useEffect(()=>{if(autoSearch>0&&autoDone.current!==autoSearch&&available&&!running.current){autoDone.current=autoSearch;void search()}},[autoSearch,available]);
 const selected=details||picked;
 return <div className="external-search" ref={searchPanel}>
 <div className="db-heading"><Globe size={20}/><h3>Søk i verdens vindatabaser</h3></div>
 <div className="db-provider-tabs">{([["auto","Auto"],["wineapi","WineAPI"],["winevery","WineVery"]] as const).map(([p,label])=><button key={p} type="button" disabled={busy} className={provider===p?"active":""} onClick={()=>{setProvider(p);setPicked(null);setDetails(null);setMatches(null);setError("");setLog([])}}>{label}</button>)}</div>
 {statusError?<p className="db-error">{statusError}</p>:status&&!available?<p className="db-error">API-nøkkelen er ikke konfigurert. Velg en tilkoblet database eller registrer manuelt.</p>:!status?<p className="disclaimer">Sjekker tilkobling…</p>:null}
 {hideInput&&<button className="button outline full" disabled={busy||!available||query.trim().length<2} onClick={()=>void search()}>Søk i valgt database</button>}
 {!hideInput&&<div className="db-search-row"><input aria-label="Eksternt vinsøk" value={query} placeholder="Produsent, vin og årgang" maxLength={120} onChange={e=>onQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();search()}}}/><button className="button primary" disabled={busy||!available||query.trim().length<2} onClick={()=>void search()}><Search size={17}/> {busy&&!picked?"Søker…":"Søk"}</button></div>}
 <p className="disclaimer">{provider==="auto"?"Automatisk databasevalg. Områdesøk prioriterer WineVery.":"Søk i "+providerName(provider)+"."} Ett kall per database, og ett ekstra kall for valgt profil.</p>
 {log.map((a,i)=><p className="db-log" key={i}>{providerName(a.provider)}: {a.error|| (a.quota?.remaining!==undefined?a.quota.remaining+" gjenstår (rapportert av API)":"Oppslag utført")}</p>)}
 {error&&<p className="db-error">{error}</p>}
 {matches&&matches.length===0&&<p>Ingen treff for «{searched}». Prøv et kortere navn eller en annen database.</p>}
 {!!matches?.length&&!picked&&<div className="db-matches"><div className="eyebrow">{matches.length} LASTEDE TREFF · {searched}</div>{matches.map(m=><button key={m.external.id} disabled={busy} onClick={()=>choose(m)}><div><b>{m.name} {m.vintage||""}</b><small>{[m.producer,m.region,m.country].filter(Boolean).join(" · ")}</small><small>{m.external.ratingCount!==undefined?m.external.ratingCount+" vurderinger · ":""}{m.vintage?"":"Årgang ikke oppgitt"}</small></div>{m.external.rating!==undefined&&<strong>{m.external.rating.toLocaleString("nb-NO")}</strong>}<ChevronRight size={17}/></button>)}</div>}
 {hasNext&&!picked&&<button className="button outline full" disabled={busy||query.trim()!==searched} onClick={()=>void search(true)}>Vis flere · ett nytt oppslag</button>}
 {selected&&<div className="db-selected">
 <button className="text-link" onClick={()=>{setPicked(null);setDetails(null);setDetailError("")}} disabled={busy}>‹ Tilbake til treff</button>
 <h3>{selected.name} {selected.vintage||""}</h3><p>{[selected.producer,selected.region,selected.country].filter(Boolean).join(" · ")}</p>
 {busy?<p>Henter vinprofil …</p>:<><Rating source={selected.external} vintage={selected.vintage}/>{!!selected.grapes?.length&&<p><b>Druer:</b> {selected.grapes.join(", ")}</p>}{!!selected.notes?.length&&<p><b>Aroma:</b> {selected.notes.join(", ")}</p>}{!!selected.food?.length&&<p><b>Mat:</b> {selected.food.join(", ")}</p>}{selected.description&&<p>{selected.description}</p>}{pending&&<p className="disclaimer">WineAPI opplyser at profilen er under berikelse. Felter kan mangle.</p>}{detailError&&<p className="db-error">{detailError} Du kan likevel bruke søketreffet.</p>}<button className="button primary full" onClick={()=>onImport(selected)}><Check size={18}/> Bruk profil og kontroller årgang</button><p className="disclaimer">Kontroller produsent, årgang og detaljer før lagring. Kun den valgte personlige kjellerposten lagres, ikke katalogen.</p></>}
 </div>}
 </div>
}
export function ExternalSearchDialog({initialQuery,onClose,onImport}:{initialQuery:string;onClose:()=>void;onImport:(m:WineMatch)=>void}){
 const [q,setQ]=useState(initialQuery);
 return <div className="overlay center" onClick={onClose}><section className="dialog scan-dialog" onClick={e=>e.stopPropagation()}><header className="modal-header"><h2>Eksternt vinsøk</h2><button className="iconbutton" onClick={onClose} aria-label="Lukk"><X/></button></header><ExternalSearch query={q} onQuery={setQ} onImport={onImport}/></section></div>
}

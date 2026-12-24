"use client";
import VintageChoice from "./vintage-choice";
import {authFetch} from "../lib/supabase-browser";
import {useEffect,useState,useRef} from "react";
import {Globe,Search,ChevronRight,Check,X,RefreshCw,Wine as WineIcon} from "lucide-react";
import {compareWineHits,labelMatchesWine,type LabelIdentity,mergeWineProfile,validVintage,ratingApplies,providerName,type WineMatch,type Provider,type Quota,type ExternalSource} from "./wine-data";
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
function HitPhoto({image,reference,name}:{image?:string;reference?:string;name:string}){
 const [failed,setFailed]=useState<string[]>([]);
 useEffect(()=>setFailed([]),[image,reference]);
 const src=[image,reference].find((value):value is string=>!!value&&!failed.includes(value));
 return <span className="hit-photo">{src?<img src={src} alt={src===image?name:"Ditt etikettbilde – referanse"} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(values=>[...values,src])}/>:<WineIcon size={26}/>} {src&&src===reference&&src!==image&&<em>Ditt bilde</em>}</span>;
}
function Rating({source,vintage}:{source:ExternalSource;vintage?:number}){
 const matches=ratingApplies(source,vintage);
 return <div className="external-rating">
 <div><span className="eyebrow">{providerName(source.provider)} · EKSTERN VURDERING</span>{matches&&source.rating!==undefined?<strong className="score">{source.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}{source.ratingCount!==undefined&&<small> · {source.ratingCount} vurderinger</small>}</strong>:<p>{matches?"Rating mangler hos denne kilden.":"Rating fra "+source.vintage+" gjelder ikke valgt årgang."}</p>}<small>{source.vintage? "Årgang "+source.vintage:"Årgang ikke oppgitt"}</small></div>
 {matches&&!!source.critics?.length&&<div className="critic-scores">{source.critics.map((c,i)=><div key={i}><span>{c.reviewer}</span><b>{c.score}</b></div>)}</div>}
 {(source.url||source.provider==="vinmonopolet")&&<p><a href={source.url||"https://www.vinmonopolet.no/p/"+encodeURIComponent(source.id)} target="_blank" rel="noreferrer">Åpne kildeprofil</a></p>}
 {source.abv!==undefined&&<p><b>Alkohol:</b> {source.abv.toLocaleString("nb-NO")}%</p>}
 </div>
}
async function fetchDetail(source:ExternalSource){const r=await authFetch("/api/wine-data?op=detail&provider="+source.provider+"&id="+encodeURIComponent(source.id),{cache:"no-store"});const d:any=await r.json();if(!r.ok)throw Error(d.error||"Kunne ikke hente vinprofilen.");return d as {match:WineMatch;quota?:Quota;pending?:boolean;retryAfter?:number}}
export function ExternalRating({wine}:{wine:Wine}){
 const [live,setLive]=useState<ExternalSource|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{setLive(null);setError("")},[wine.id]);
 if(!wine.external)return null;
 const source=live||wine.external;
 async function refresh(){if(!wine.external||busy)return;setBusy(true);setError("");try{const d=await fetchDetail(wine.external);setLive(d.match.external)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 return <section><h2>Ekstern rating</h2>{!live&&!source.rating&&!source.critics?.length?<p className="disclaimer">Ekstern rating hentes direkte ved behov.</p>:<Rating source={source} vintage={wine.vintage}/>}<button className="button outline full" onClick={refresh} disabled={busy}><RefreshCw size={16}/>{busy?"Henter…":"Hent oppdatert rating · 1 kall"}</button>{error&&<p className="db-error">{error}</p>}<p className="disclaimer">Separat fra din egen vurdering og regionale årgangspoeng. Eksterne data kan være ufullstendige.</p></section>
}
export function ExternalSearch({query,onQuery,onImport,autoSearch=0,hideInput=false,vintageHint=0,labelPhoto="",labelIdentity}:{hideInput?:boolean;vintageHint?:number;labelPhoto?:string;labelIdentity?:LabelIdentity;autoSearch?:number;query:string;onQuery:(q:string)=>void;onImport:(match:WineMatch)=>void}){
 const {status,error:statusError}=useProviderStatus();
 const [provider,setProvider]=useState<Provider|"auto">("auto"),[busy,setBusy]=useState(false),[error,setError]=useState(""),[matches,setMatches]=useState<WineMatch[]|null>(null),[picked,setPicked]=useState<WineMatch|null>(null),[details,setDetails]=useState<WineMatch|null>(null),[detailError,setDetailError]=useState(""),[pending,setPending]=useState(false),[log,setLog]=useState<{provider:Provider;error?:string;quota?:Quota}[]>([]),[searched,setSearched]=useState("");
 const [resultPage,setResultPage]=useState(1),[hasNext,setHasNext]=useState(false),[resultProvider,setResultProvider]=useState<Provider|"auto">("auto");
 const [loadingImages,setLoadingImages]=useState(false),[imageNotice,setImageNotice]=useState("");
 const [chosenVintage,setChosenVintage]=useState(0),[vintageConfirmed,setVintageConfirmed]=useState(false),[retryAt,setRetryAt]=useState(0);
 useEffect(()=>{if(!retryAt)return;const timer=setTimeout(()=>setRetryAt(0),Math.max(0,retryAt-Date.now()));return()=>clearTimeout(timer)},[retryAt]);
 const running=useRef(false);
 const available=!!status&&(provider==="auto"?status.wineapi||status.winevery||status.vinmonopolet:status[provider]);
 async function search(more=false,override?:Provider){
  if(running.current||!available||query.trim().length<2)return;
  running.current=true;setBusy(true);setError("");setImageNotice("");if(!more)setMatches(null);setPicked(null);setDetails(null);setDetailError("");setPending(false);setLog([]);setSearched(query.trim());
  const next=more?resultPage+1:1;
  try{const r=await authFetch("/api/wine-data?op=search&page="+next+"&provider="+(override||(more?resultProvider:provider))+"&q="+encodeURIComponent(query.trim()),{cache:"no-store"});const d:any=await r.json();setLog(d.attempts||[]);if(!r.ok)throw Error(d.error);setMatches(old=>more?[...(old||[]),...(d.matches||[])].filter((m,i,a)=>a.findIndex(x=>x.external.provider===m.external.provider&&x.external.id===m.external.id)===i):d.matches||[]);setResultPage(next);setHasNext(!!d.hasNext);setResultProvider(d.provider||provider)}catch(e:any){setError(e.message||"Søket mislyktes.")}finally{running.current=false;setBusy(false)}
 }
 async function choose(m:WineMatch,refresh=false){
  if(running.current)return;
  running.current=true;setBusy(true);setPicked(m);setDetailError("");setPending(false);
  if(!refresh){setDetails(null);setChosenVintage(validVintage(vintageHint)||validVintage(m.vintage)||0);setVintageConfirmed(false);setRetryAt(0)}
  try{
   const d=await fetchDetail(m.external),merged=mergeWineProfile(m,d.match);setDetails(merged);setMatches(old=>old?old.map(x=>x.external.provider===merged.external.provider&&x.external.id===merged.external.id?merged:x):null);setPending(!!d.pending);
   if(!refresh&&!validVintage(vintageHint))setChosenVintage(validVintage(merged.vintage)||0);
   setRetryAt(d.retryAfter?Date.now()+d.retryAfter*1000:0);
   if(d.quota)setLog(l=>[...l.filter(x=>x.provider!==d.quota!.provider),{provider:d.quota!.provider,quota:d.quota}]);
  }catch(e:any){setDetailError(e.message||"Kunne ikke hente detaljer.")}
  finally{running.current=false;setBusy(false)}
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

 useEffect(()=>{if(autoSearch>0&&autoDone.current!==autoSearch&&available&&!running.current){autoDone.current=autoSearch;void search()}},[autoSearch,available]);
 const plausible=(matches||[]).filter(m=>relevance(m)>=.5);
 async function loadImages(){
  if(running.current)return;
  const candidates=[...plausible].sort((a,b)=>compareWineHits(a,b,relevance,labelIdentity)).filter(m=>!m.bottleImage&&m.external.provider==="wineapi").slice(0,3);
  if(!candidates.length)return;running.current=true;setBusy(true);setLoadingImages(true);setImageNotice("");
  try{
   const responses=await Promise.allSettled(candidates.map(async m=>mergeWineProfile(m,(await fetchDetail(m.external)).match)));
   const updates=responses.flatMap(result=>result.status==="fulfilled"?[result.value]:[]);
   setMatches(old=>old?old.map(m=>updates.find(x=>x.external.provider===m.external.provider&&x.external.id===m.external.id)||m):null);
   setImageNotice(!updates.length?"Kunne ikke hente bilder.":updates.some(x=>x.bottleImage)?"Bilder hentet.":"Ingen bilder hos kilden.");
  }finally{running.current=false;setBusy(false);setLoadingImages(false)}
 }
 const selected=details||picked;
 return <div className="external-search" ref={searchPanel}>
 {statusError?<p className="db-error">{statusError}</p>:status&&!available?<p className="db-error">Vinsøket er ikke tilkoblet. Kontroller API-oppsettet i Innstillinger.</p>:!status?<p className="disclaimer">Sjekker tilkobling…</p>:null}
 {!hideInput&&<div className="db-search-row"><input aria-label="Eksternt vinsøk" value={query} placeholder="Produsent, vin og årgang" maxLength={120} onChange={e=>onQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();search()}}}/><button className="button primary" disabled={busy||!available||query.trim().length<2} onClick={()=>void search()}><Search size={17}/> {busy&&!picked?"Søker…":"Søk"}</button></div>}
 {log.length>0&&<details className="source-details"><summary>Kilder{log.some(x=>x.error&&x.error!=="Ikke konfigurert"&&x.error!=="Ikke konfigurert for denne kontoen")?" · begrenset tilgang":""}</summary>{log.map(x=><p key={x.provider}><b>{providerName(x.provider)}</b>: {x.error||"Søk fullført"}</p>)}{imageNotice&&<p>{imageNotice}</p>}<small>«Hent bilder» bruker inntil tre profiloppslag. Ett oppslag per kilde. Profil hentes ved valg. Ukjent årgang betyr at kilden ikke oppgir den.</small></details>}
 {busy&&!picked&&<p className="search-progress" role="status">{loadingImages?"Henter bilder …":"Søker etter vin …"}</p>}
 {error&&<p className="db-error">{error}</p>}
 {matches&&plausible.length===0&&<p>Ingen relevante navnetreff for «{searched}». Kontroller produsent og vinnavn.</p>}
 {!!plausible.length&&!picked&&<div className="result-list"><div className="results-heading"><span>{plausible.length} treff</span>{plausible.some(m=>!m.bottleImage&&m.external.provider==="wineapi")&&<button className="text-link" title="Inntil tre profiloppslag" disabled={busy} onClick={()=>void loadImages()}>Hent bilder</button>}</div>{imageNotice&&<p className="image-notice" role="status">{imageNotice}</p>}{[...plausible].sort((a,b)=>compareWineHits(a,b,relevance,labelIdentity)).map(m=><button className="wine-hit" key={m.external.provider+m.external.id} disabled={busy} onClick={()=>choose(m)}>
 <HitPhoto image={m.bottleImage} reference={labelMatchesWine(m,labelIdentity)?labelPhoto:undefined} name={m.name}/>
 <span className="hit-info"><b>{m.name}</b><span>{m.producer}</span><small>{m.vintage?m.vintage+" · ":""}{providerName(m.external.provider)}</small></span>
 <span className="hit-rating"><b>{m.external.rating!==undefined?"★ "+m.external.rating.toLocaleString("nb-NO",{maximumFractionDigits:2}):"—"}</b>{m.external.rating!==undefined&&<small>{m.external.ratingCount!==undefined?m.external.ratingCount+" vurderinger":""}</small>}</span>
 </button>)}</div>}
 {resultProvider==="vinmonopolet"&&!picked&&matches&&<button className="button outline full" disabled={busy||!status?.wineapi&&!status?.winevery} onClick={()=>void search(false,status?.wineapi?"wineapi":"winevery")}>Finn flere viner og vurderinger</button>}
 {hasNext&&!picked&&<button className="button outline full" disabled={busy||query.trim()!==searched} onClick={()=>void search(true)}>Vis flere resultater</button>}
 {selected&&<div className="db-selected">
 <button className="text-link" onClick={()=>{setPicked(null);setDetails(null);setDetailError("");setRetryAt(0)}} disabled={busy}>‹ Treff</button>
 {(selected.bottleImage||labelPhoto)&&<img className="selected-bottle" src={selected.bottleImage||labelPhoto} alt={selected.bottleImage?selected.name:"Ditt etikettbilde"} referrerPolicy="no-referrer"/>}
 <h3>{selected.name}</h3><p>{[selected.producer,selected.region,selected.country].filter(Boolean).join(" · ")}</p>
 {busy?<p role="status">Henter vinprofil …</p>:<>
 <div className="vintage-confirmation">
 <VintageChoice value={chosenVintage} onChange={year=>{setChosenVintage(year);setVintageConfirmed(false)}} label="Årgang"/>
 {selected.vintage&&chosenVintage!==selected.vintage?<small className="year-mismatch">Kildeprofil: {selected.vintage}</small>:null}
 <button className={"button "+(vintageConfirmed?"outline":"primary")} disabled={vintageConfirmed} onClick={()=>setVintageConfirmed(true)}><Check size={16}/>{vintageConfirmed?"Bekreftet: ":"Bekreft: "}{chosenVintage||"ukjent / NV"}</button>
 </div>
 <Rating source={selected.external} vintage={chosenVintage}/>
 <dl className="wine-profile-facts">
 {[["Vintype",selected.type],["Land",selected.country],["Region",selected.region],["Appellasjon",selected.appellation],["Druer",selected.grapes?.join(", ")],["Klassifikasjon",selected.external.classification],["Stil",selected.external.style],["Fylde",selected.external.body],["Syre",selected.external.acidity]].filter(([,v])=>v).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
 </dl>
 {!!selected.notes?.length&&<p><b>Aroma:</b> {selected.notes.join(", ")}</p>}
 {!!selected.profile?.some(n=>n>0)&&<div className="profile-meters">{["Fylde","Syre","Sødme","Tannin"].map((label,i)=><div key={label}><span>{label}</span><meter min={0} max={5} value={selected.profile?.[i]||0}/><small>{selected.profile?.[i]?selected.profile[i]+" / 5":"Ikke oppgitt"}</small></div>)}</div>}
 {!!selected.food?.length&&<p><b>Mat:</b> {selected.food.join(", ")}</p>}
 {selected.description&&<p>{selected.description}</p>}
 {detailError&&<p className="db-error">{detailError}</p>}
 <details className="source-details"><summary>Detaljer om kilden</summary><p>{providerName(selected.external.provider)}{selected.vintage?" · "+selected.vintage:" · årgang ikke oppgitt"}</p>{pending&&<p>Profilen venter på oppdatering. Flere opplysninger er ikke garantert.</p>}<p>Flaskens årgang velges separat. Rating og fakta beholder kildegrunnlaget sitt. En rating uten oppgitt årgang er ikke bekreftet for valgt årgang.</p><p>Profiloppdatering bruker ett API-kall. Vivino åpnes separat.</p></details>
 <div className="profile-source-actions"><button className="button outline" disabled={!!retryAt} onClick={()=>void choose(selected,true)}><RefreshCw size={16}/>{retryAt?"Vent før nytt oppslag":"Hent profil på nytt"}</button><a className="button outline" href={"https://www.vivino.com/search/wines?q="+encodeURIComponent([selected.producer,selected.name,chosenVintage||""].filter(Boolean).join(" "))} target="_blank" rel="noreferrer">Søk hos Vivino ↗</a></div>

 <button className="button primary full" disabled={!vintageConfirmed} onClick={()=>onImport({...selected,vintage:chosenVintage})}><Check size={18}/> Bruk profil{chosenVintage?" · "+chosenVintage:" · ukjent / NV"}</button>
 
 </>}
 </div>}
 </div>
}
export function ExternalSearchDialog({initialQuery,onClose,onImport,vintageHint=0}:{vintageHint?:number;initialQuery:string;onClose:()=>void;onImport:(m:WineMatch)=>void}){
 const [q,setQ]=useState(initialQuery);
 return <div className="overlay center" onClick={onClose}><section className="dialog scan-dialog" onClick={e=>e.stopPropagation()}><header className="modal-header"><h2>Eksternt vinsøk</h2><button className="iconbutton" onClick={onClose} aria-label="Lukk"><X/></button></header><ExternalSearch vintageHint={vintageHint} autoSearch={initialQuery.trim().length>=2?1:0} query={q} onQuery={setQ} onImport={onImport}/></section></div>
}

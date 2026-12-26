"use client";
import WineHitPhoto from "./wine-hit-photo";
import {wineDetail,cachedWineImage} from "../lib/wine-details";
import VintageChoice from "./vintage-choice";
import {authFetch} from "../lib/supabase-browser";
import {useEffect,useState,useRef} from "react";
import {Search,Check,X,RefreshCw,Wine as WineIcon} from "lucide-react";
import {groupWineHits,wineTitle,wineOrigin,type WineHitGroup,compareWineHits,labelMatchesWine,type LabelIdentity,mergeWineProfile,validVintage,ratingApplies,providerName,type WineMatch,type Provider,type ExternalSource} from "./wine-data";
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
 const matches=ratingApplies(source,vintage);
 return <div className="external-rating">
 <div><span className="eyebrow">{providerName(source.provider)} · EKSTERN VURDERING</span>{matches&&source.rating!==undefined?<strong className="score">{source.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}{source.ratingCount!==undefined&&<small> · {source.ratingCount} vurderinger</small>}</strong>:<p>{matches?"Rating mangler hos denne kilden.":"Rating fra "+source.vintage+" gjelder ikke valgt årgang."}</p>}<small>{source.vintage? "Årgang "+source.vintage:"Årgang ikke oppgitt"}</small></div>
 {matches&&!!source.critics?.length&&<div className="critic-scores">{source.critics.map((c,i)=><div key={i}><span>{c.reviewer}</span><b>{c.score}</b></div>)}</div>}
 {(source.url||source.provider==="vinmonopolet")&&<p><a href={source.url||"https://www.vinmonopolet.no/p/"+encodeURIComponent(source.id)} target="_blank" rel="noreferrer">Åpne kildeprofil</a></p>}
 {source.abv!==undefined&&<p><b>Alkohol:</b> {source.abv.toLocaleString("nb-NO")}%</p>}
 </div>
}
const fetchDetail=wineDetail;
export function ExternalRating({wine}:{wine:Wine}){
 const [live,setLive]=useState<ExternalSource|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{setLive(null);setError("")},[wine.id]);
 if(!wine.external)return null;
 const source=live||wine.external;
 async function refresh(){if(!wine.external||busy)return;setBusy(true);setError("");try{const d=await fetchDetail(wine.external,{force:true});setLive(d.match.external)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 return <section><h2>Ekstern rating</h2>{!live&&!source.rating&&!source.critics?.length?<p className="disclaimer">Ekstern rating hentes direkte ved behov.</p>:<Rating source={source} vintage={wine.vintage}/>}<button className="button outline full" onClick={refresh} disabled={busy}><RefreshCw size={16}/>{busy?"Henter…":"Hent oppdatert rating · 1 kall"}</button>{error&&<p className="db-error">{error}</p>}<p className="disclaimer">Separat fra din egen vurdering og regionale årgangspoeng. Eksterne data kan være ufullstendige.</p></section>
}
export function ExternalSearch({query,onQuery,onImport,autoSearch=0,hideInput=false,vintageHint=0,labelPhoto="",labelIdentity,onStageChange}:{onStageChange?:(selected:boolean)=>void;hideInput?:boolean;vintageHint?:number;labelPhoto?:string;labelIdentity?:LabelIdentity;autoSearch?:number;query:string;onQuery:(q:string)=>void;onImport:(match:WineMatch)=>void}){
 const {status,error:statusError}=useProviderStatus();
 const [provider]=useState<Provider|"auto">("auto"),[busy,setBusy]=useState(false),[error,setError]=useState(""),[matches,setMatches]=useState<WineMatch[]|null>(null),[picked,setPicked]=useState<WineMatch|null>(null),[details,setDetails]=useState<WineMatch|null>(null),[detailError,setDetailError]=useState(""),[pending,setPending]=useState(false),[searched,setSearched]=useState("");
 const [resultPage,setResultPage]=useState(1),[hasNext,setHasNext]=useState(false),[resultProvider,setResultProvider]=useState<Provider|"auto">("auto");
 const autoImages=useRef({generation:0,requested:new Set<string>(),count:0});
 useEffect(()=>()=>{autoImages.current.generation++},[]);
 const [activeGroup,setActiveGroup]=useState<WineHitGroup|null>(null);
 const listScroll=useRef(0),backButton=useRef<HTMLButtonElement>(null),lastHit=useRef<string|null>(null);
 const stageCallback=useRef(onStageChange);stageCallback.current=onStageChange;
 useEffect(()=>{stageCallback.current?.(!!picked)},[!!picked]);
 const [chosenVintage,setChosenVintage]=useState(0),[retryAt,setRetryAt]=useState(0);
 useEffect(()=>{if(!retryAt)return;const timer=setTimeout(()=>setRetryAt(0),Math.max(0,retryAt-Date.now()));return()=>clearTimeout(timer)},[retryAt]);
 const running=useRef(false);
 const available=!!status&&(provider==="auto"?status.wineapi||status.winevery||status.vinmonopolet:status[provider]);
 async function search(more=false,override?:Provider){
  if(running.current||!available||query.trim().length<2)return;
  running.current=true;setBusy(true);setError("");if(!more)setMatches(null);setPicked(null);setDetails(null);setDetailError("");setPending(false);setSearched(query.trim());
  if(!more)autoImages.current={generation:autoImages.current.generation+1,requested:new Set(),count:0};
  const next=more?resultPage+1:1;
  try{const r=await authFetch("/api/wine-data?op=search&page="+next+"&provider="+(override||(more?resultProvider:provider))+"&q="+encodeURIComponent(query.trim()),{cache:"no-store"});const d:any=await r.json();if(!r.ok)throw Error(d.error);setMatches(old=>more?[...(old||[]),...(d.matches||[])].filter((m,i,a)=>a.findIndex(x=>x.external.provider===m.external.provider&&x.external.id===m.external.id)===i):d.matches||[]);setResultPage(next);setHasNext(!!d.hasNext);setResultProvider(d.provider||provider)}catch(e:any){setError(e.message||"Søket mislyktes.")}finally{running.current=false;setBusy(false)}
 }
 function showGroup(group:WineHitGroup){
  listScroll.current=searchPanel.current?.closest(".dialog")?.scrollTop||0;lastHit.current=group.key;setActiveGroup(group);void choose(group.match);
  requestAnimationFrame(()=>{const dialog=searchPanel.current?.closest(".dialog");if(dialog)dialog.scrollTop=0;backButton.current?.focus({preventScroll:true})});
 }
 function backToResults(){setPicked(null);setDetails(null);setDetailError("");setRetryAt(0);requestAnimationFrame(()=>{const dialog=searchPanel.current?.closest(".dialog");if(dialog)dialog.scrollTop=listScroll.current;Array.from(searchPanel.current?.querySelectorAll<HTMLButtonElement>(".wine-hit")||[]).find(button=>button.dataset.wineKey===lastHit.current)?.focus({preventScroll:true})})}
 async function choose(m:WineMatch,refresh=false){
  if(running.current)return;
  running.current=true;setBusy(true);setPicked(m);setDetailError("");setPending(false);
  if(!refresh){setDetails(null);setChosenVintage(validVintage(vintageHint)||validVintage(m.vintage)||0);setRetryAt(0)}
  try{
   const d=await fetchDetail(m.external,{force:refresh}),merged=mergeWineProfile(m,d.match);setDetails(merged);setMatches(old=>old?old.map(x=>x.external.provider===merged.external.provider&&x.external.id===merged.external.id?merged:x):null);setPending(!!d.pending);
   if(!refresh&&!validVintage(vintageHint))setChosenVintage(validVintage(merged.vintage)||0);
   setRetryAt(d.retryAfter?Date.now()+d.retryAfter*1000:0);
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
 const plausible=(matches||[]).filter(m=>relevance(m)===1);
 const groups=groupWineHits([...plausible].sort((a,b)=>compareWineHits(a,b,relevance,labelIdentity)));
 function applyImageMatch(update:WineMatch,generation:number){
  if(generation!==autoImages.current.generation)return;
  setMatches(old=>old?old.map(m=>m.external.provider===update.external.provider&&m.external.id===update.external.id?mergeWineProfile(m,update):m):null);
 }
 async function automaticImage(match:WineMatch){
  if(match.bottleImage||match.external.provider!=="wineapi")return;
  const generation=autoImages.current.generation,key=match.external.provider+":"+match.external.id;
  if(autoImages.current.requested.has(key))return;
  autoImages.current.requested.add(key);
  try{
   const cached=await cachedWineImage(match.external);if(generation!==autoImages.current.generation)return;
   if(cached.known){if(cached.url)applyImageMatch({...match,bottleImage:cached.url},generation);return}
   if(cached.blocked||autoImages.current.count>=6)return;
   autoImages.current.count++;
   const detail=await fetchDetail(match.external);applyImageMatch(detail.match,generation);
  }catch{}
 }
 const selected=details||picked;
 return <div className="external-search" ref={searchPanel}>
 {statusError?<p className="db-error">{statusError}</p>:status&&!available?<p className="db-error">Vinsøket er ikke tilkoblet. Kontroller API-oppsettet i Innstillinger.</p>:!status?<p className="disclaimer">Sjekker tilkobling…</p>:null}
 {!hideInput&&!picked&&<div className="db-search-row"><input aria-label="Eksternt vinsøk" value={query} placeholder="Produsent, vin og årgang" maxLength={120} onChange={e=>onQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();search()}}}/><button className="button primary" disabled={busy||!available||query.trim().length<2} onClick={()=>void search()}><Search size={17}/> {busy&&!picked?"Søker…":"Søk"}</button></div>}
 {busy&&!picked&&<p className="search-progress" role="status">Søker etter vin …</p>}
 {error&&<p className="db-error">{error}</p>}
 {matches&&plausible.length===0&&<p>Ingen relevante navnetreff for «{searched}». Kontroller produsent og vinnavn.</p>}
 {!!groups.length&&!picked&&<div className="result-list" aria-label="Søkeresultater">{groups.map(group=>{const m=group.match;return <button className="wine-hit" key={group.key} data-wine-key={group.key} disabled={busy} onClick={()=>showGroup(group)}>
 <WineHitPhoto match={m} reference={labelMatchesWine(m,labelIdentity)?labelPhoto:undefined} onVisible={automaticImage} requestKey={searched}/>
 <span className="hit-info"><b>{wineTitle(m)}{m.vintage&&!new RegExp("\\b"+m.vintage+"\\b").test(m.name)?" "+m.vintage:""}</b>
 <span>{[m.type,wineOrigin(m)].filter(Boolean).join(" · ")}</span>
 <small>{providerName(m.external.provider)}{m.volumeMl?" · "+(m.volumeMl/10).toLocaleString("nb-NO")+" cl":""}{group.variants.length>1?" · "+group.variants.length+" profiler":""}</small></span>
 {m.external.rating!==undefined&&<span className="hit-rating"><b>★ {m.external.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}</b><small>{m.external.vintage?m.external.vintage:"Årgang ikke oppgitt"}</small></span>}
 </button>})}</div>}
 {resultProvider==="vinmonopolet"&&!picked&&matches&&<button className="button outline full" disabled={busy||!status?.wineapi&&!status?.winevery} onClick={()=>void search(false,status?.wineapi?"wineapi":"winevery")}>Finn flere viner og vurderinger</button>}
 {hasNext&&!picked&&<button className="button outline full" disabled={busy||query.trim()!==searched} onClick={()=>void search(true)}>Vis flere resultater</button>}
 {selected&&<div className="db-selected wine-product">
 <button ref={backButton} className="text-link product-back" onClick={backToResults} disabled={busy}>‹ Tilbake</button>
 <div className="product-summary">
 <div className="product-bottle">{selected.bottleImage||labelMatchesWine(selected,labelIdentity)&&labelPhoto?<img src={selected.bottleImage||labelPhoto} alt={selected.bottleImage?selected.name:"Ditt etikettbilde"} referrerPolicy="no-referrer"/>:<WineIcon size={48}/>}</div>
 <div className="product-identity">{selected.type&&<span className="product-type">{selected.type}vin</span>}<h3>{wineTitle(selected)}</h3>{wineOrigin(selected)&&<p>{wineOrigin(selected)}</p>}
 {selected.external.rating!==undefined&&ratingApplies(selected.external,chosenVintage)&&<div className="product-score"><b>★ {selected.external.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}</b><small>{selected.external.ratingCount!==undefined?selected.external.ratingCount+" vurderinger · ":""}{selected.external.vintage||"Årgang ikke oppgitt"} · {providerName(selected.external.provider)}</small></div>}
 </div></div>
 {activeGroup&&activeGroup.variants.length>1&&<label className="product-variants"><span>Tilgjengelige profiler</span><select aria-label="Tilgjengelige profiler" value={selected.external.provider+":"+selected.external.id} disabled={busy} onChange={e=>{const match=activeGroup.variants.find(m=>m.external.provider+":"+m.external.id===e.target.value);if(match)void choose(match)}}>{activeGroup.variants.map(m=><option key={m.external.provider+":"+m.external.id} value={m.external.provider+":"+m.external.id}>{[providerName(m.external.provider),m.vintage||"Årgang ikke oppgitt",m.volumeMl?(m.volumeMl/10).toLocaleString("nb-NO")+" cl":"", "#"+m.external.id].filter(Boolean).join(" · ")}</option>)}</select></label>}
 {busy?<p role="status">Henter vinprofil …</p>:<>
 <div className="product-year"><VintageChoice value={chosenVintage} onChange={setChosenVintage} label="Årgang"/>{selected.vintage&&chosenVintage!==selected.vintage?<small className="year-mismatch">Kildeprofil: {selected.vintage}</small>:null}</div>
 <dl className="wine-profile-facts">
 {[["Druer",selected.grapes?.join(", ")],["Volum",selected.volumeMl?(selected.volumeMl/10).toLocaleString("nb-NO")+" cl":null],["Alkohol",selected.external.abv!==undefined?selected.external.abv.toLocaleString("nb-NO")+" %":null],["Klassifikasjon",selected.external.classification],["Stil",selected.external.style]].filter(([,v])=>v).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
 </dl>
 {selected.description&&<p className="product-description">{selected.description}</p>}
 {!!selected.notes?.length&&<p><b>Aroma:</b> {selected.notes.join(", ")}</p>}
 {!!selected.food?.length&&<p><b>Passer til:</b> {selected.food.join(", ")}</p>}
 {detailError&&<p className="db-error">{detailError}</p>}
 <div className="product-source"><span>{providerName(selected.external.provider)}</span><a href={selected.external.url||(selected.external.provider==="vinmonopolet"?"https://www.vinmonopolet.no/p/"+encodeURIComponent(selected.external.id):"https://www.vivino.com/search/wines?q="+encodeURIComponent(wineTitle(selected)))} target="_blank" rel="noreferrer">{selected.external.url||selected.external.provider==="vinmonopolet"?"Åpne produkt ↗":"Søk hos Vivino ↗"}</a>{(detailError||pending)&&<button className="text-link" disabled={!!retryAt} onClick={()=>void choose(selected,true)}>Prøv igjen</button>}</div>
 <button className="button primary full product-use" onClick={()=>onImport({...selected,vintage:chosenVintage})}><Check size={18}/> {chosenVintage?"Bruk vin · "+chosenVintage:"Bruk uten årgang"}</button>
 </>}
 </div>}

 </div>
}
export function ExternalSearchDialog({initialQuery,onClose,onImport,vintageHint=0}:{vintageHint?:number;initialQuery:string;onClose:()=>void;onImport:(m:WineMatch)=>void}){
 const [q,setQ]=useState(initialQuery);
 return <div className="overlay center" onClick={onClose}><section className="dialog scan-dialog" onClick={e=>e.stopPropagation()}><header className="modal-header"><h2>Eksternt vinsøk</h2><button className="iconbutton" onClick={onClose} aria-label="Lukk"><X/></button></header><ExternalSearch vintageHint={vintageHint} autoSearch={initialQuery.trim().length>=2?1:0} query={q} onQuery={setQ} onImport={onImport}/></section></div>
}

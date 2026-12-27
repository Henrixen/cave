"use client";
import WineRefinements,{emptyWineFilters,refineWine} from "./wine-refinements";
import {fetchWineImage} from "../lib/wine-images";
import {sameWine,combinedWineHits,combineWine,searchVintage,searchableWine,displayWineTitle} from "../lib/wine-search";
import WineHitPhoto from "./wine-hit-photo";
import {wineDetail} from "../lib/wine-details";
import VintageChoice from "./vintage-choice";
import {authFetch} from "../lib/supabase-browser";
import {swipeDirection,blocksSwipe,type TouchPoint} from "../lib/swipe";
import {useEffect,useState,useRef} from "react";
import {Search,Check,X,RefreshCw} from "lucide-react";
import {wineOrigin,labelMatchesWine,type LabelIdentity,mergeWineProfile,validVintage,ratingApplies,providerName,type WineMatch,type WineHitGroup,type ExternalSource} from "./wine-data";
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
export function ExternalSearch({query,onQuery,onImport,autoSearch=0,hideInput=false,vintageHint=0,labelPhoto="",labelIdentity,onStageChange,actions}:{actions?:{label:string;onSelect:(wine:WineMatch)=>void;disabled?:(wine:WineMatch)=>boolean}[];onStageChange?:(selected:boolean)=>void;hideInput?:boolean;vintageHint?:number;labelPhoto?:string;labelIdentity?:LabelIdentity;autoSearch?:number;query:string;onQuery:(q:string)=>void;onImport:(match:WineMatch)=>void}){
 const {status,error:statusError}=useProviderStatus();
 const [busy,setBusy]=useState(false),[error,setError]=useState(""),[matches,setMatches]=useState<WineMatch[]|null>(null),[picked,setPicked]=useState<WineHitGroup|null>(null),[detailError,setDetailError]=useState(""),[searched,setSearched]=useState(""),[chosenVintage,setChosenVintage]=useState(0),[page,setPage]=useState(1),[hasNext,setHasNext]=useState(false),[imageBusy,setImageBusy]=useState(false),[imageNotice,setImageNotice]=useState("");
 const [facets,setFacets]=useState({...emptyWineFilters});
 const running=useRef(false),generation=useRef(0),autoDone=useRef(0),imageRequests=useRef(new Set<string>()),imageCount=useRef(0),panel=useRef<HTMLDivElement>(null),backButton=useRef<HTMLButtonElement>(null),listScroll=useRef(0),lastKey=useRef(""),callback=useRef(onStageChange);callback.current=onStageChange;
 useEffect(()=>{callback.current?.(!!picked)},[!!picked]);
 useEffect(()=>()=>{generation.current++},[]);
 const available=!!status&&(status.wineapi||status.winevery||status.vinmonopolet);
 async function search(more=false){
  if(running.current||!available||query.trim().length<2)return;
  const current=more?generation.current:++generation.current,next=more?page+1:1;
  running.current=true;setBusy(true);setError("");setImageNotice("");setPicked(null);
  if(!more){setFacets({...emptyWineFilters});setImageBusy(false);imageRequests.current=new Set();imageCount.current=0}
  try{const response=await authFetch("/api/wine-data?op=search&page="+next+"&provider=auto&q="+encodeURIComponent(query.trim()));const data=await response.json();if(!response.ok)throw Error(data.error);if(current!==generation.current)return;setSearched(query.trim());setMatches(old=>more?[...(old||[]),...(data.matches||[])]:data.matches||[]);setPage(next);setHasNext(!!data.hasNext)}catch(e:any){if(current===generation.current)setError(e.message||"Søket mislyktes.")}finally{if(current===generation.current){running.current=false;setBusy(false)}}
 }
 useEffect(()=>{if(autoSearch>0&&autoDone.current!==autoSearch&&available&&!running.current){autoDone.current=autoSearch;void search()}},[autoSearch,available,busy]);
 const requestedYear=searchVintage(searched)||validVintage(vintageHint);
 const allGroups=combinedWineHits((matches||[]).filter(m=>searchableWine(m,searched)),requestedYear);
 const groups=allGroups.filter(g=>refineWine(g.match,{...facets,year:"all"})&&(facets.year==="all"||g.variants.some(v=>String(v.vintage||0)===facets.year)||g.match.vintageBasis==="requested"&&String(g.match.vintage)===facets.year)).map(g=>facets.year==="all"?g:{...g,match:combineWine(g.variants,Number(facets.year))});
 const waitingForSearch=busy||autoSearch>autoDone.current&&(!status||available);
 const scrollRoot=()=>panel.current?.closest<HTMLElement>(".scanner-results")||panel.current?.closest<HTMLElement>(".dialog");
 function applyImage(update:WineMatch){
  const imageSource=update.imageSource||update.external;
  const apply=(m:WineMatch)=>{
   const source=m.imageSource||m.external;
   if(imageSource.provider==="vinmonopolet"&&source.provider===imageSource.provider&&source.id===imageSource.id)return {...m,bottleImage:update.bottleImage,imageSource:update.bottleImage?m.imageSource:undefined,imageChecked:!!update.bottleImage||m.external.provider==="vinmonopolet"};
   if(m.external.provider===update.external.provider&&m.external.id===update.external.id)return {...mergeWineProfile(m,update),bottleImage:update.bottleImage,imageChecked:true};
   return m;
  };
  setMatches(old=>old?.map(apply)||null);
  setPicked(old=>old?{...old,variants:old.variants.map(apply)}:null);
 }
 function imageCandidate(group:WineHitGroup,year=group.match.vintage){const candidates=group.variants.filter(m=>!year||!m.vintage||m.vintage===year);return candidates.find(m=>m.bottleImage&&!m.imageChecked)||candidates.find(m=>m.external.provider==="wineapi"&&!m.imageChecked)}
 async function automaticImage(match:WineMatch){
  const group=groups.find(g=>g.variants.some(m=>m.external.provider===match.external.provider&&m.external.id===match.external.id));
  const candidate=group&&imageCandidate(group,match.vintage);if(!candidate||imageCount.current>=6)return;
  const imageSource=candidate.imageSource||candidate.external;const key=imageSource.provider+":"+imageSource.id;if(imageRequests.current.has(key))return;
  imageRequests.current.add(key);imageCount.current++;
  const current=generation.current;try{const update=await fetchWineImage(candidate);if(current===generation.current)applyImage(update)}catch{}
 }
 async function loadImages(){
  if(imageBusy||busy)return;setImageBusy(true);setImageNotice("");const current=generation.current;
  const candidates=groups.filter(g=>!g.match.bottleImage||!g.match.imageChecked).flatMap(g=>g.variants.filter(m=>(!g.match.vintage||!m.vintage||m.vintage===g.match.vintage)&&(!m.bottleImage||!m.imageChecked)&&(!!m.bottleImage||m.external.provider==="wineapi"))).slice(0,12);
  let found=0,failed=0,index=0;
  async function worker(){while(index<candidates.length){const candidate=candidates[index++];try{const update=await fetchWineImage(candidate,true);if(current!==generation.current)return;applyImage(update);if(update.bottleImage)found++}catch{failed++}}}
  try{await Promise.all([worker(),worker()]);if(current===generation.current)setImageNotice(found?"Bilder oppdatert.":failed?"Kunne ikke hente alle bildene. Prøv igjen senere.":"Ingen flere bilder tilgjengelig.")}finally{if(current===generation.current)setImageBusy(false)}
 }
 async function choose(group:WineHitGroup,year=group.match.vintage??requestedYear??0){
  if(running.current)return;running.current=true;setPicked(group);setChosenVintage(year);setBusy(true);setDetailError("");const current=generation.current;
  // Enrich one suitable record per provider, using the same cache and concurrency limit.
  const records=[...group.variants],providers=[...new Set(records.map(m=>m.external.provider))];
  const targets=providers.map(provider=>records.filter(m=>m.external.provider===provider&&(!year||!m.vintage||m.vintage===year)).sort((a,b)=>Number(b.vintage===year)-Number(a.vintage===year))[0]).filter((m):m is WineMatch=>!!m);
  try{
   const results=await Promise.allSettled(targets.map(async m=>{const detail=(await wineDetail(m.external)).match;if(!sameWine(m,detail))throw Error("Vinprofilen samsvarer ikke med treffet.");return detail}));
   if(current!==generation.current)return;
   const updates=results.flatMap(result=>result.status==="fulfilled"?[result.value]:[]);
   const enrich=(m:WineMatch)=>{const update=updates.find(u=>u.external.provider===m.external.provider&&u.external.id===m.external.id);if(!update)return m;const merged=mergeWineProfile(m,update);return m.imageChecked?{...merged,bottleImage:m.bottleImage,imageSource:m.imageSource,imageChecked:true}:merged};
   setPicked(old=>old&&old.key===group.key?{...old,variants:old.variants.map(enrich)}:old);
   setMatches(old=>old?.map(enrich)||null);
   if(results.length&&!updates.length)setDetailError("Viser tilgjengelige opplysninger.");
  }finally{if(current===generation.current){running.current=false;setBusy(false)}}
 }
 function open(group:WineHitGroup){listScroll.current=scrollRoot()?.scrollTop||window.scrollY;lastKey.current=group.key;void choose(group);requestAnimationFrame(()=>{const dialog=scrollRoot();if(dialog)dialog.scrollTop=0;else panel.current?.scrollIntoView({block:"start"});backButton.current?.focus({preventScroll:true})})}
 function back(){setPicked(null);setDetailError("");requestAnimationFrame(()=>{const dialog=scrollRoot();if(dialog)dialog.scrollTop=listScroll.current;else window.scrollTo({top:listScroll.current});Array.from(panel.current?.querySelectorAll<HTMLButtonElement>(".wine-hit")||[]).find(button=>button.dataset.wineKey===lastKey.current)?.focus({preventScroll:true})})}
 const touch=useRef<TouchPoint|null>(null);
 const selected=picked?combineWine(picked.variants,chosenVintage):null;
 return <div className="external-search" ref={panel} aria-busy={waitingForSearch} onTouchStart={e=>{touch.current=null;if(!picked||blocksSwipe(e.target)||e.touches.length!==1)return;const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY}}} onTouchEnd={e=>{const t=e.changedTouches[0],first=touch.current;touch.current=null;if(picked&&t&&swipeDirection(first,{x:t.clientX,y:t.clientY})===1){e.stopPropagation();e.preventDefault();back()}}}>
 {statusError?<p className="db-error">{statusError}</p>:status&&!available?<p className="db-error">Vinsøket er ikke tilkoblet. Kontroller Innstillinger.</p>:null}
 {!hideInput&&!picked&&<form className="unified-search" onSubmit={e=>{e.preventDefault();void search()}}><Search size={19}/><input aria-label="Vinsøk" value={query} placeholder="Vin, produsent og årgang" maxLength={120} onChange={e=>onQuery(e.target.value)}/><button className="button primary" disabled={busy||query.trim().length<2}>Søk</button></form>}
 {!picked&&<div className="result-status" role="status" aria-live="polite">{waitingForSearch?"Søker …":""}</div>}
 {error&&<p className="db-error">{error}</p>}
 {matches&&!groups.length&&!waitingForSearch&&<p>Ingen treff. Prøv vinnavn eller produsent.</p>}
 {!!allGroups.length&&!picked&&<WineRefinements wines={allGroups.flatMap(g=>[...g.variants,g.match])} value={facets} onChange={setFacets}/>}
 {!!groups.length&&!picked&&<><div className="image-tools"><button className="text-link" disabled={busy||imageBusy} onClick={()=>void loadImages()}>{imageBusy?"Henter bilder …":"Hent bilder"}</button>{imageNotice&&<small role="status">{imageNotice}</small>}</div><div className="result-list" aria-label="Søkeresultater">{groups.map(group=>{const m=group.match;return <button className="wine-hit" key={group.key} data-wine-key={group.key} disabled={busy} onClick={()=>open(group)}>
 <WineHitPhoto match={m} reference={group.variants.some(v=>labelMatchesWine(v,labelIdentity))?labelPhoto:undefined} onVisible={automaticImage} requestKey={searched}/>
 <span className="hit-info"><b>{displayWineTitle(m)}</b><span>{[m.type,wineOrigin(m),m.volumeMl?(m.volumeMl/10).toLocaleString("nb-NO")+" cl":""].filter(Boolean).join(" · ")}</span>{m.vintageBasis==="requested"&&<small>{m.vintage} valgt</small>}</span>
 {m.external.rating!==undefined&&<span className="hit-rating"><b>★ {m.external.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}</b>{!m.external.vintage&&<small>Generell rating</small>}</span>}
 </button>})}</div></>}
 {hasNext&&!picked&&<button className="button outline full" disabled={busy||query.trim()!==searched} onClick={()=>void search(true)}>Vis flere</button>}
 {selected&&<div className="db-selected wine-product">
 <button ref={backButton} className="text-link product-back" onClick={back} disabled={busy}>‹ Tilbake</button>
 <div className="product-summary"><div className="product-bottle"><WineHitPhoto match={selected} reference={picked?.variants.some(v=>labelMatchesWine(v,labelIdentity))?labelPhoto:undefined} onVisible={automaticImage} requestKey={searched}/></div><div className="product-identity">{selected.type&&<span className="product-type">{selected.type}vin</span>}<h3>{displayWineTitle(selected)}</h3>{wineOrigin(selected)&&<p>{wineOrigin(selected)}</p>}{selected.external.rating!==undefined&&<div className="product-score"><b>★ {selected.external.rating.toLocaleString("nb-NO",{maximumFractionDigits:2})}</b><small>{selected.external.ratingCount!==undefined?selected.external.ratingCount+" vurderinger":""}{!selected.external.vintage?" · Generell rating":""}</small></div>}</div></div>
 {busy?<p role="status">Henter opplysninger …</p>:<>
 <div className="product-year"><VintageChoice value={chosenVintage} onChange={year=>{setChosenVintage(year);if(picked)void choose(picked,year)}} label="Årgang"/>{selected.vintageBasis==="requested"&&<small>{chosenVintage} valgt av deg</small>}</div>
 <dl className="wine-profile-facts">{[["Druer",selected.grapes?.join(", ")],["Volum",selected.volumeMl?(selected.volumeMl/10).toLocaleString("nb-NO")+" cl":null],["Alkohol",selected.external.abv!==undefined?selected.external.abv.toLocaleString("nb-NO")+" %":null],["Stil",selected.external.style]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
 {selected.description&&<p className="product-description">{selected.description}</p>}{!!selected.notes?.length&&<p><b>Aroma:</b> {selected.notes.join(", ")}</p>}{!!selected.food?.length&&<p><b>Passer til:</b> {selected.food.join(", ")}</p>}
 {detailError&&<small>{detailError}</small>}
 {actions?<div className="wine-destination" aria-label="Hva vil du gjøre med vinen?">{actions.map(action=><button key={action.label} className="button outline" disabled={action.disabled?.(selected)} onClick={()=>action.onSelect(selected)}>{action.label}</button>)}</div>:<button className="button primary full product-use" onClick={()=>onImport(selected)}><Check size={18}/>{chosenVintage?"Bruk vin · "+chosenVintage:"Bruk uten årgang"}</button>}
 </>}
 </div>}
 </div>
}
export function ExternalSearchDialog({initialQuery,onClose,onImport,vintageHint=0}:{vintageHint?:number;initialQuery:string;onClose:()=>void;onImport:(m:WineMatch)=>void}){
 const [q,setQ]=useState(initialQuery);
 return <div className="overlay center" onClick={onClose}><section className="dialog scan-dialog" onClick={e=>e.stopPropagation()}><header className="modal-header"><h2>Eksternt vinsøk</h2><button className="iconbutton" onClick={onClose} aria-label="Lukk"><X/></button></header><ExternalSearch vintageHint={vintageHint} autoSearch={initialQuery.trim().length>=2?1:0} query={q} onQuery={setQ} onImport={onImport}/></section></div>
}

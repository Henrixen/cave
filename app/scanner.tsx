"use client";
import ScanCamera,{type CaptureKind} from "./scan-camera";
import ScanHistory from "./scan-history";
import {scanThumbnail,type ScanRecord} from "../lib/scan-history";
import VintageChoice from "./vintage-choice";
import {validVintage} from "./wine-data";

import {useEffect,useRef,useState} from "react";
import {Search,X,Plus,Minus,Bookmark,ChevronRight,Wine as WineIcon} from "lucide-react";
import {decodeBarcode} from "../lib/barcode-reader";

import {recognizeLabel} from "../lib/recognize-label";
import {authFetch} from "../lib/supabase-browser";
import type {WineMatch,LabelIdentity} from "./wine-data";
import {ExternalSearch} from "./external-wine-search";
import type {Wine} from "./data";
type Props={mode:"in"|"out";wines:Wine[];close:()=>void;onMode:(m:"in"|"out")=>void;onPick:(w:Wine,code?:string)=>void;onNew:(code?:string,photo?:string,suggestion?:Partial<Wine>,wish?:boolean)=>void;onWish:(wine:Wine)=>void;onMenu:(image?:string,kind?:"menu"|"receipt")=>void;scans:ScanRecord[];onScan:(scan:ScanRecord)=>void};
export default function Scanner({mode,wines,close,onMode,onPick,onNew,onMenu,onWish,scans,onScan}:Props){
 const [captureKind,setCaptureKind]=useState<CaptureKind>("label"),[historyOpen,setHistoryOpen]=useState(false);
 const dialog=useRef<HTMLElement>(null),previousScroll=useRef(0);
 const [profileOpen,setProfileOpen]=useState(false);
 function openHistory(){previousScroll.current=dialog.current?.scrollTop||0;setHistoryOpen(true);requestAnimationFrame(()=>{if(dialog.current)dialog.current.scrollTop=0})}
 function backFromHistory(){setHistoryOpen(false);requestAnimationFrame(()=>{if(dialog.current)dialog.current.scrollTop=previousScroll.current})}
 const latestScan=useRef<ScanRecord|null>(null);
 const [barcodeMatch,setBarcodeMatch]=useState<WineMatch|null>(null);
 const [wish,setWish]=useState(false);
 const [labelVintage,setLabelVintage]=useState(0),[labelIdentity,setLabelIdentity]=useState<LabelIdentity|undefined>(),[fullPhoto,setFullPhoto]=useState(false);
 const [query,setQuery]=useState(""),[barcode,setBarcode]=useState(""),[photo,setPhoto]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[searchId,setSearchId]=useState(0),[searched,setSearched]=useState(false),[labelText,setLabelText]=useState("");
 const job=useRef(0);
 useEffect(()=>()=>{job.current++},[]);
 async function remember(query:string,kind:"label"|"barcode",image="",vintage=0,producer=""){
  const record:ScanRecord={id:crypto.randomUUID(),date:new Date().toISOString(),query:query.slice(0,120),kind,mode:wish?"wish":mode,vintage,producer};
  if(image)try{record.photo=await scanThumbnail(image)}catch{}
  latestScan.current=record;onScan(record);
 }
 function useProfile(match:WineMatch){
  const record=latestScan.current;if(record)onScan({...record,name:match.name,producer:match.producer,vintage:match.vintage||0,type:match.type,region:match.region,country:match.country,confirmed:true});
  onNew(barcode,photo,match,wish);
 }
 function chooseLocal(wine:Wine){const record=latestScan.current;if(record)onScan({...record,name:wine.name,producer:wine.producer,vintage:wine.vintage,type:wine.type,region:wine.region,country:wine.country,confirmed:true});if(wish)onWish(wine);else onPick(wine,barcode)}
 function resume(scan:ScanRecord){job.current++;latestScan.current=scan;setPhoto("");setBarcode("");setBarcodeMatch(null);setQuery(scan.query);setLabelVintage(scan.vintage);setLabelText("");setHistoryOpen(false);setLabelIdentity(undefined);setProfileOpen(false);setMessage("");setSearched(true);setSearchId(n=>n+1)}
 const gtin=(value:string)=>value.replace(/\D/g,"").padStart(14,"0");
 const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const local=wines.filter(w=>barcode?gtin(w.barcode||"")===gtin(barcode):query.trim().length>1&&norm(query).split(/\W+/).filter(Boolean).every(token=>norm([w.name,w.producer,w.vintage,w.region].join(" ")).includes(token))&&(!labelVintage||mode!=="out"||w.vintage===labelVintage)).slice(0,15);
 function search(){if(query.trim().length<2)return;setSearched(true);setSearchId(n=>n+1)}
 async function foundCode(value:string){
  setBarcodeMatch(null);setBarcode(value);setMessage("Strekkode "+value+" lest.");
  await remember(value,"barcode");
  if(wines.some(w=>gtin(w.barcode||"")===gtin(value)))return;
  if(mode==="out"){setMessage("Flasken finnes ikke med denne strekkoden i kjelleren. Søk på navn.");return}
  const id=++job.current;setBusy(true);
  try{
   const r=await authFetch("/api/lookup?code="+encodeURIComponent(value));const d=await r.json();
   if(id!==job.current)return;if(!r.ok)throw Error(d.error);
   if(!d.found){setMessage(d.notice||"Koden er lest, men finnes ikke i indeksen. Synkroniser Vinmonopolet i Innstillinger, eller bruk etikett.");return}
   if(d.match){setBarcodeMatch(d.match);setMessage("Funnet hos Vinmonopolet. Kontroller etikett og årgang før registrering.");return}
   setQuery([d.producer,d.name].filter(Boolean).join(" ").slice(0,120));setSearched(true);setSearchId(n=>n+1);setMessage("Fant produktnavn. Bekreft riktig vin og årgang i treffene.");
  }catch(e:any){if(id===job.current)setMessage(e.message||"Oppslaget mislyktes.")}
  finally{if(id===job.current)setBusy(false)}
 }
 async function identify(image:string){
  const id=++job.current;setLabelVintage(0);setLabelIdentity(undefined);setPhoto(image);setBarcodeMatch(null);setBarcode("");setBarcodeMatch(null);setSearched(false);setQuery("");setLabelText("");setBusy(true);
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try{
   const result=await Promise.race([recognizeLabel(image,m=>{if(id===job.current)setMessage(m)}),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(Error("Lesingen tok for lang tid. Prøv et nytt bilde.")),90000)})]);
   if(id!==job.current)return;setQuery(result.query);setLabelText(result.text);setLabelIdentity({producer:result.producer,wine:result.wine});setLabelVintage(validVintage(result.vintage)||0);await remember(result.query,"label",image,validVintage(result.vintage)||0,result.producer);if(id!==job.current)return;
   if(result.confidence<65){setMessage((result.method==="vision"?"AI":"Vanlig tekstlesing")+": Usikker lesing. Rett vinnavnet før du trykker Søk.");return}
   setMessage("");if(mode==="in"){setSearched(true);setSearchId(n=>n+1)}
  }catch(e:any){if(id===job.current)setMessage(e.message||"Kunne ikke lese bildet.")}
  finally{clearTimeout(timeout);if(id===job.current)setBusy(false)}
 }
 async function filePhoto(file:File,kind:"label"|"barcode"){
  const url=URL.createObjectURL(file),img=new Image();setMessage("Åpner bilde …");setBusy(true);
  try{
   await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=reject;img.src=url});
   if(kind==="barcode"){
    setMessage("Leser strekkoden …");const code=await decodeBarcode(img);
    if(code)await foundCode(code);else setMessage("Ingen lesbar strekkode. Ta bilde av selve strekene, eller bruk etikett.");
   }else{
    const c=document.createElement("canvas"),scale=Math.min(1,2200/img.width,2600/img.height);c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);
    await identify(c.toDataURL("image/jpeg",.94));
   }
  }catch(e:any){setMessage(e.message||"Kunne ikke lese bildet.")}
  finally{URL.revokeObjectURL(url);setBusy(false)}
 }
 async function menuImage(image:string){onMenu(image,captureKind==="receipt"?"receipt":"menu")}
 async function chooseFile(file:File){
  if(captureKind==="label"||captureKind==="barcode"){await filePhoto(file,captureKind);return}
  const url=URL.createObjectURL(file),img=new Image();setBusy(true);
  try{await new Promise<void>((ok,no)=>{img.onload=()=>ok();img.onerror=()=>no(Error("Kunne ikke åpne bildet"));img.src=url});const c=document.createElement("canvas"),scale=Math.min(1,2200/img.width,3000/img.height);c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);await menuImage(c.toDataURL("image/jpeg",.9))}catch(e:any){setMessage(e.message)}finally{URL.revokeObjectURL(url);setBusy(false)}
 }
 return <div className="overlay center" onClick={close}><section ref={dialog} className="dialog scan-dialog scan-clean scan-camera-dialog refined-search" onClick={e=>e.stopPropagation()}>
 <header className="modal-header"><h2>{historyOpen?"Mine skanninger":mode==="out"?"Registrer ut":wish?"Ønsker":"Legg til vin"}</h2><button className="iconbutton" aria-label="Lukk" onClick={close}><X/></button></header>
 {historyOpen&&<ScanHistory records={scans} onBack={backFromHistory} onResume={resume}/>}
 <div className="scanner-content" hidden={historyOpen} inert={historyOpen}>
 <div className="scanner-controls" hidden={profileOpen} inert={profileOpen}>
 <div className="scan-mode">{(["in","out"] as const).map(m=><button key={m} className={!wish&&mode===m?"active":""} disabled={busy} onClick={()=>{job.current++;setBusy(false);setSearched(false);setSearchId(0);setQuery("");setMessage("");setWish(false);setCaptureKind("label");onMode(m)}}>{m==="in"?<Plus/>:<Minus/>}{m==="in"?"Inn":"Ut"}</button>)}<button className={wish?"active":""} disabled={busy} onClick={()=>{setSearched(false);setSearchId(0);setQuery("");setMessage("");setCaptureKind("label");onMode("in");setWish(true)}}><Bookmark/> Ønsker</button></div>

 <form className="unified-search" onSubmit={e=>{e.preventDefault();search()}}><Search size={19}/><input aria-label="Vinnavn, produsent eller årgang" placeholder={mode==="out"?"Søk i kjelleren":"Vin, produsent eller årgang"} value={query} maxLength={120} onChange={e=>{setQuery(e.target.value);setBarcode("")}}/><button className="button primary" disabled={busy||query.trim().length<2}>Søk</button></form>
 {!historyOpen&&!photo&&<ScanCamera pauseToken={searchId} documentsEnabled={mode==="in"&&!wish} kind={captureKind} onKind={setCaptureKind} onImage={captureKind==="menu"||captureKind==="receipt"?menuImage:identify} onFile={file=>void chooseFile(file)} onBarcode={foundCode} onHistory={openHistory} busy={busy}/>}
 {photo&&<div className="scan-return-actions"><button className="button outline" disabled={busy} onClick={()=>{job.current++;setPhoto("");setSearched(false);setMessage("");setQuery("");setLabelText("");setBarcodeMatch(null);latestScan.current=null}}>Nytt bilde</button><button className="button outline" disabled={busy} onClick={openHistory}>Historikk</button></div>}
 {photo&&<button className="label-preview" onClick={()=>setFullPhoto(true)} aria-label="Vis etikettbildet i full størrelse"><img src={photo} alt="Etikettbildet ditt"/><span>{busy?"Leser …":"Se bildet"}</span></button>}
 {message&&<p className="scan-feedback" role="status" aria-live="polite">{message}</p>}

 {photo&&labelText&&<div className="scan-year-compact"><VintageChoice value={labelVintage} onChange={setLabelVintage} label="Årgang"/></div>}
 {captureKind==="barcode"&&<div className="barcode-entry"><form onSubmit={e=>{e.preventDefault();void foundCode(barcode)}}><input aria-label="EAN eller UPC" placeholder="EAN / UPC" inputMode="numeric" value={barcode} onChange={e=>setBarcode(e.target.value.replace(/\D/g,""))}/><button className="button outline" disabled={busy||!/^\d{8,14}$/.test(barcode)}>Finn</button></form></div>}
 </div>
 <div className="scanner-results">
 <div hidden={profileOpen} inert={profileOpen}>
 {!!local.length&&<div className="local-matches"><small>{mode==="out"?"I KJELLEREN":"DINE REGISTRERTE VINER"}</small>{local.map(w=><button key={w.id} onClick={()=>chooseLocal(w)}><WineIcon size={22}/><span><b>{w.name}</b><small>{w.producer} · {w.vintage||"Årgang ukjent"}</small></span><ChevronRight size={18}/></button>)}</div>}
 {mode==="out"&&query.length>1&&!local.length&&<p className="scan-feedback">Ingen treff blant flaskene dine. Rett navnet eller bruk en registrert strekkode.</p>}
 {barcodeMatch&&mode==="in"&&<div className="record-wine"><div><b>{barcodeMatch.name}</b><p>{barcodeMatch.vintage||"Årgang ukjent"} · Vinmonopolet</p><button className="button primary" onClick={()=>useProfile(barcodeMatch)}>Bruk produkt og bekreft</button></div></div>}
 </div>
 {mode==="in"&&<div hidden={!searched} inert={!searched}><ExternalSearch onStageChange={setProfileOpen} hideInput vintageHint={labelVintage} labelPhoto={photo} labelIdentity={labelIdentity} autoSearch={searchId} query={query} onQuery={setQuery} onImport={useProfile}/></div>}
 </div>
 {mode==="in"&&!profileOpen&&<button className="text-link manual-add" onClick={()=>onNew(barcode,photo,labelVintage?{vintage:labelVintage}:undefined,wish)}><Plus size={16}/> Legg til manuelt</button>}
 </div>
 {fullPhoto&&<div className="label-lightbox" role="dialog" aria-modal="true" aria-label="Etikettbildet" onClick={()=>setFullPhoto(false)}><button aria-label="Lukk bildet"><X/></button><img src={photo} alt="Etikettbildet ditt i full størrelse"/></div>}
 </section></div>
}

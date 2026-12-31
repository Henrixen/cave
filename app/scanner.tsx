"use client";
import {matchesWineQuery} from "../lib/wine-query";
import {swipeDirection,blocksSwipe,type TouchPoint} from "../lib/swipe";
import ScanProgress from "./scan-progress";
import WineAddPanel from "./wine-add-panel";
import WineHitPhoto from "./wine-hit-photo";
import {preferredWineImage} from "../lib/provider-images";
import {sameWine} from "../lib/wine-search";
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
type Props={onCommit?:(match:WineMatch,qty:number,destination:"in"|"out"|"wish",photo?:string,barcode?:string)=>void;onImages?:(matches:WineMatch[])=>void;stock?:Record<string,number>;mode:"in"|"out";wines:Wine[];close:()=>void;onMode:(m:"in"|"out")=>void;onPick:(w:Wine,code?:string,mode?:"in"|"out")=>void;onNew:(code?:string,photo?:string,suggestion?:Partial<Wine>,wish?:boolean)=>void;onWish:(wine:Wine)=>void;onMenu:(image?:string,kind?:"menu"|"receipt")=>void;scans:ScanRecord[];onScan:(scan:ScanRecord)=>void};
export default function Scanner({mode,wines,close,onMode,onPick,onNew,onMenu,onWish,scans,onScan,stock={},onImages,onCommit}:Props){
 const [captureKind,setCaptureKind]=useState<CaptureKind>("label"),[historyOpen,setHistoryOpen]=useState(false);
 const dialog=useRef<HTMLElement>(null),previousScroll=useRef(0);
 const [profileOpen,setProfileOpen]=useState(false);
 function openHistory(){previousScroll.current=(dialog.current?.querySelector<HTMLElement>(".scanner-content")||dialog.current)?.scrollTop||0;setHistoryOpen(true);requestAnimationFrame(()=>{if(dialog.current)dialog.current.scrollTop=0})}
 function backFromHistory(){setHistoryOpen(false);requestAnimationFrame(()=>{const target=dialog.current?.querySelector<HTMLElement>(".scanner-content")||dialog.current;if(target)target.scrollTop=previousScroll.current})}
 const latestScan=useRef<ScanRecord|null>(null);
 const [barcodeMatch,setBarcodeMatch]=useState<WineMatch|null>(null);
 const [localChoice,setLocalChoice]=useState<Wine|null>(null);
 const [labelVintage,setLabelVintage]=useState(0),[labelIdentity,setLabelIdentity]=useState<LabelIdentity|undefined>(),[fullPhoto,setFullPhoto]=useState(false);
 const [query,setQuery]=useState(""),[barcode,setBarcode]=useState(""),[photo,setPhoto]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[searchId,setSearchId]=useState(0),[searched,setSearched]=useState(false),[labelText,setLabelText]=useState("");
 const job=useRef(0),touch=useRef<TouchPoint|null>(null);
 useEffect(()=>()=>{job.current++},[]);
 async function remember(query:string,kind:"label"|"barcode",image="",vintage=0,producer=""){
  const record:ScanRecord={id:crypto.randomUUID(),date:new Date().toISOString(),query:query.slice(0,120),kind,mode:"in",vintage,producer};
  if(image)try{record.photo=await scanThumbnail(image)}catch{}
  latestScan.current=record;onScan(record);
 }
 function useProfile(match:WineMatch,destination:"in"|"out"|"wish"="in"){
  const record=latestScan.current;if(record)onScan({...record,mode:destination,name:match.name,producer:match.producer,vintage:match.vintage||0,type:match.type,region:match.region,country:match.country,confirmed:true});
  if(destination==="out"){const found=owned(match);if(found)onPick(found,barcode,"out");return}
  onNew(barcode,photo,match,destination==="wish");
 }
 function owned(match:WineMatch){return wines.find(w=>(stock[w.id]||0)>0&&w.vintage===(match.vintage||0)&&sameWine({...w,external:w.external||{provider:"wineapi",id:w.id,at:""}},match))}
 function chooseLocal(wine:Wine){setLocalChoice(wine)}
 function localAction(destination:"in"|"out"|"wish"){if(!localChoice)return;const record=latestScan.current;if(record)onScan({...record,mode:destination,name:localChoice.name,producer:localChoice.producer,vintage:localChoice.vintage,confirmed:true});if(destination==="wish")onWish(localChoice);else onPick(localChoice,barcode,destination)}

 function resume(scan:ScanRecord){job.current++;latestScan.current=scan;setPhoto("");setBarcode("");setBarcodeMatch(null);setQuery(scan.query);setLabelVintage(scan.vintage);setLabelText("");setHistoryOpen(false);setLabelIdentity(undefined);setProfileOpen(false);setMessage("");setSearched(true);setSearchId(n=>n+1)}
 const gtin=(value:string)=>value.replace(/\D/g,"").padStart(14,"0");
 const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const local=wines.filter(w=>barcode?gtin(w.barcode||"")===gtin(barcode):query.trim().length>1&&matchesWineQuery(w,query)&&(!labelVintage||mode!=="out"||w.vintage===labelVintage)).slice(0,15);
 function search(){if(query.trim().length<2)return;setSearched(true);setSearchId(n=>n+1)}
 async function foundCode(value:string){
  setBarcodeMatch(null);setBarcode(value);setMessage("Strekkode "+value+" lest.");
  await remember(value,"barcode");
  const localWine=wines.find(w=>gtin(w.barcode||"")===gtin(value));if(localWine){setLocalChoice(localWine);return}
  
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
   setMessage(result.confidence<65?"Usikker lesing. Kontroller vinnavn og årgang i treffene.":"");setSearched(true);setSearchId(n=>n+1)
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
 return <div className="overlay center" onClick={close}><section ref={dialog} className="dialog scan-dialog scan-clean scan-camera-dialog refined-search scan-experience" onClick={e=>e.stopPropagation()} onTouchStart={e=>{touch.current=null;if(blocksSwipe(e.target)||e.touches.length!==1)return;const t=e.touches[0];touch.current={x:t.clientX,y:t.clientY}}} onTouchEnd={e=>{const t=e.changedTouches[0],first=touch.current;touch.current=null;if(t&&swipeDirection(first,{x:t.clientX,y:t.clientY})===1&&(historyOpen||localChoice||fullPhoto||barcodeMatch)){e.stopPropagation();e.preventDefault();if(fullPhoto)setFullPhoto(false);else if(historyOpen)backFromHistory();else if(barcodeMatch)setBarcodeMatch(null);else setLocalChoice(null)}}}>
 <header className="modal-header"><h2>{historyOpen?"Mine skanninger":"Finn vin"}</h2><button className="iconbutton" aria-label="Lukk" onClick={close}><X/></button></header>
 {historyOpen&&<ScanHistory records={scans} onBack={backFromHistory} onResume={resume}/>}
 <div className="scanner-content" hidden={historyOpen} inert={historyOpen}>
 <div className={"scanner-controls "+(photo&&searched?"has-scan-results":"")} hidden={profileOpen||!!localChoice||!!barcodeMatch} inert={profileOpen||!!localChoice||!!barcodeMatch}>


 <form className="unified-search" onSubmit={e=>{e.preventDefault();search()}}><Search size={19}/><input aria-label="Vinnavn, produsent eller årgang" placeholder={mode==="out"?"Søk i kjelleren":"Vin, produsent eller årgang"} value={query} maxLength={120} onChange={e=>{setQuery(e.target.value);setBarcode("")}}/><button className="button primary" disabled={busy||query.trim().length<2}>Søk</button></form>
 {!!query.trim()&&!photo&&<div className="scan-quick-tools"><button className="text-link" onClick={()=>{job.current++;setBusy(false);setQuery("");setSearched(false);setMessage("");setBarcodeMatch(null)}}>Kamera / bilde</button><button className="text-link" onClick={openHistory}>Historikk</button></div>}
 {!historyOpen&&!photo&&!query.trim()&&!busy&&<ScanCamera autoStart pauseToken={searchId} documentsEnabled={true} kind={captureKind} onKind={setCaptureKind} onImage={captureKind==="menu"||captureKind==="receipt"?menuImage:identify} onFile={file=>void chooseFile(file)} onBarcode={foundCode} onHistory={openHistory} busy={busy}/>}
 {photo&&<div className="scan-return-actions"><button className="button outline" disabled={busy} onClick={()=>{job.current++;setPhoto("");setSearched(false);setMessage("");setQuery("");setLabelText("");setBarcodeMatch(null);latestScan.current=null}}>Nytt bilde</button><button className="button outline" disabled={busy} onClick={openHistory}>Historikk</button></div>}
 {photo&&!busy&&<button className="label-preview" onClick={()=>setFullPhoto(true)} aria-label="Vis etikettbildet i full størrelse"><img src={photo} alt="Etikettbildet ditt"/><span>{busy?"Leser …":"Se bildet"}</span></button>}
 {busy&&<ScanProgress photo={photo||undefined} title={photo?"Leser etiketten":"Finner vinen"} detail={photo?"Finner navn, produsent og årgang":"Ser etter en match i vinkildene"}/>}
 {message&&!busy&&<p className="scan-feedback" role="status" aria-live="polite">{message}</p>}

 {photo&&labelText&&!searched&&<div className="scan-year-compact"><VintageChoice value={labelVintage} onChange={setLabelVintage} label="Årgang"/></div>}
 {captureKind==="barcode"&&<div className="barcode-entry"><form onSubmit={e=>{e.preventDefault();void foundCode(barcode)}}><input aria-label="EAN eller UPC" placeholder="EAN / UPC" inputMode="numeric" value={barcode} onChange={e=>setBarcode(e.target.value.replace(/\D/g,""))}/><button className="button outline" disabled={busy||!/^\d{8,14}$/.test(barcode)}>Finn</button></form></div>}
 </div>
 <div className="scanner-results">
 {localChoice&&(onCommit?<WineAddPanel match={{...localChoice,bottleImage:preferredWineImage(localChoice),external:localChoice.external||{provider:"wineapi",id:localChoice.id,at:""}}} year={localChoice.vintage} onYear={year=>setLocalChoice(w=>w?{...w,vintage:year}:null)} onBack={()=>setLocalChoice(null)} canOut={!!stock[localChoice.id]&&wines.some(w=>w.id===localChoice.id&&w.vintage===localChoice.vintage)} onSave={(qty,destination)=>onCommit({...localChoice,external:localChoice.external||{provider:"wineapi",id:localChoice.id,at:""}},qty,destination,photo,barcode)}/>:<div className="local-wine-choice"><button className="text-link" onClick={()=>setLocalChoice(null)}>‹ Tilbake</button><h3>{localChoice.name}</h3><div className="wine-destination"><button onClick={()=>localAction("in")}>+ Inn</button><button disabled={!(stock[localChoice.id]>0)} onClick={()=>localAction("out")}>− Ut</button><button onClick={()=>localAction("wish")}>♡ Ønsker</button></div></div>)}
 <div hidden={profileOpen||!!localChoice||!!barcodeMatch} inert={profileOpen||!!localChoice||!!barcodeMatch}>
 {!!local.length&&<div className="local-matches"><small>{mode==="out"?"I KJELLEREN":"DINE REGISTRERTE VINER"}</small>{local.map(w=><button key={w.id} onClick={()=>chooseLocal(w)}><WineHitPhoto match={{...w,bottleImage:preferredWineImage(w),imageChecked:true,external:w.external||{provider:"wineapi",id:w.id,at:""}}} onVisible={async()=>{}} requestKey={w.id}/><span><b>{w.name}</b><small>{w.producer} · {w.vintage||"Årgang ukjent"}</small></span><ChevronRight size={18}/></button>)}</div>}
 

 </div>
 {barcodeMatch&&onCommit?<WineAddPanel match={barcodeMatch} year={barcodeMatch.vintage||0} onYear={year=>setBarcodeMatch(m=>m?{...m,vintage:year}:null)} onBack={()=>setBarcodeMatch(null)} canOut={!!owned(barcodeMatch)} onSave={(q,d)=>onCommit(barcodeMatch,q,d,photo,barcode)}/>:barcodeMatch&&<div className="record-wine"><div><b>{barcodeMatch.name}</b><p>{barcodeMatch.vintage||"Årgang ukjent"} · Vinmonopolet</p><div className="wine-destination"><button className="button outline" onClick={()=>useProfile(barcodeMatch,"in")}>+ Inn</button><button className="button outline" disabled={!owned(barcodeMatch)} onClick={()=>useProfile(barcodeMatch,"out")}>− Ut</button><button className="button outline" onClick={()=>useProfile(barcodeMatch,"wish")}>♡ Ønsker</button></div></div></div>}
 {<div hidden={!searched||!!localChoice||!!barcodeMatch} inert={!searched||!!barcodeMatch}><ExternalSearch onCommit={onCommit?(m,q,d)=>onCommit(m,q,d,photo,barcode):undefined} onImages={onImages} onStageChange={setProfileOpen} hideInput vintageHint={labelVintage} labelPhoto={photo} labelIdentity={labelIdentity} autoSearch={searchId} query={query} onQuery={setQuery} onImport={useProfile} actions={[{label:"+ Inn",onSelect:m=>useProfile(m,"in")},{label:"− Ut",onSelect:m=>useProfile(m,"out"),disabled:m=>!owned(m)},{label:"♡ Ønsker",onSelect:m=>useProfile(m,"wish")}]} /></div>}
 </div>
 </div>
 {!historyOpen&&!profileOpen&&!localChoice&&!barcodeMatch&&<div className="scan-dialog-footer"><button className="text-link manual-add" onClick={()=>onNew(barcode,photo,labelVintage?{vintage:labelVintage}:undefined,false)}><Plus size={16}/> Legg til manuelt</button></div>}
 {fullPhoto&&<div className="label-lightbox" role="dialog" aria-modal="true" aria-label="Etikettbildet" onClick={()=>setFullPhoto(false)}><button aria-label="Lukk bildet"><X/></button><img src={photo} alt="Etikettbildet ditt i full størrelse"/></div>}
 </section></div>
}

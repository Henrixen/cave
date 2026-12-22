"use client";
import AIReadingStatus from "./ai-reading-status";
import {useEffect,useRef,useState} from "react";
import {Camera,ImagePlus,ScanLine,Search,X,Plus,Minus,UtensilsCrossed,Bookmark,ChevronRight,Wine as WineIcon} from "lucide-react";
import {decodeBarcode} from "../lib/barcode-reader";
import {cropVideo} from "../lib/label-reader";
import {recognizeLabel} from "../lib/recognize-label";
import {authFetch} from "../lib/supabase-browser";
import type {WineMatch} from "./wine-data";
import {ExternalSearch} from "./external-wine-search";
import type {Wine} from "./data";
type Props={mode:"in"|"out";wines:Wine[];close:()=>void;onMode:(m:"in"|"out")=>void;onPick:(w:Wine,code?:string)=>void;onNew:(code?:string,photo?:string,suggestion?:Partial<Wine>,wish?:boolean)=>void;onWish:(wine:Wine)=>void;onMenu:()=>void};
export default function Scanner({mode,wines,close,onMode,onPick,onNew,onMenu,onWish}:Props){
 const [barcodeMatch,setBarcodeMatch]=useState<WineMatch|null>(null);
 const [wish,setWish]=useState(false);
 const [query,setQuery]=useState(""),[barcode,setBarcode]=useState(""),[photo,setPhoto]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[camera,setCamera]=useState<"label"|"barcode"|null>(null),[searchId,setSearchId]=useState(0),[searched,setSearched]=useState(false),[manual,setManual]=useState(false),[labelText,setLabelText]=useState("");
 const video=useRef<HTMLVideoElement>(null),frame=useRef<HTMLDivElement>(null),stream=useRef<MediaStream|null>(null),interval=useRef<ReturnType<typeof setInterval>|null>(null),job=useRef(0),reading=useRef(false);
 const stop=()=>{stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(interval.current)clearInterval(interval.current);interval.current=null};
 useEffect(()=>()=>{job.current++;stop()},[]);
 const gtin=(value:string)=>value.replace(/\D/g,"").padStart(14,"0");
 const local=wines.filter(w=>barcode?gtin(w.barcode||"")===gtin(barcode):query.trim().length>1&&[w.name,w.producer,w.vintage,w.region].join(" ").toLowerCase().includes(query.toLowerCase())).slice(0,15);
 function search(){if(query.trim().length<2)return;setSearched(true);setSearchId(n=>n+1)}
 async function foundCode(value:string){
  stop();setCamera(null);setBarcodeMatch(null);setBarcode(value);setManual(false);setMessage("Strekkode "+value+" lest.");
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
  const id=++job.current;setPhoto(image);setBarcodeMatch(null);setBarcode("");setBarcodeMatch(null);setSearched(false);setQuery("");setLabelText("");setBusy(true);
  let timeout:ReturnType<typeof setTimeout>|undefined;
  try{
   const result=await Promise.race([recognizeLabel(image,m=>{if(id===job.current)setMessage(m)}),new Promise<never>((_,reject)=>{timeout=setTimeout(()=>reject(Error("Lesingen tok for lang tid. Prøv et nytt bilde.")),90000)})]);
   if(id!==job.current)return;setQuery(result.query);setLabelText(result.text);
   if(result.confidence<65){setMessage((result.method==="vision"?"AI":"Vanlig tekstlesing")+": Usikker lesing. Rett vinnavnet før du trykker Søk.");return}
   setMessage((result.method==="vision"?"Lest med AI":"Lest med vanlig tekstlesing")+(result.vintage?" · årgang "+result.vintage:"")+". Kontroller navn og årgang.");if(mode==="in"){setSearched(true);setSearchId(n=>n+1)}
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
 async function start(kind:"label"|"barcode"){
  stop();const cameraJob=++job.current;setMessage("");setBusy(true);setCamera(kind);
  try{
   const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"},width:{ideal:1920},height:{ideal:1080}},audio:false});
   if(cameraJob!==job.current){media.getTracks().forEach(t=>t.stop());return}
   stream.current=media;
   // The video is mounted before the async permission request completes.
   if(!video.current){media.getTracks().forEach(t=>t.stop());throw Error("Prøv kameraet igjen.")}
   video.current.srcObject=media;await video.current.play();
   setMessage(kind==="barcode"?"Hold strekkoden i rammen. Den leses automatisk.":"Fyll rammen med etiketten. Hold kameraet rett mot flasken.");
   if(kind==="barcode")interval.current=setInterval(async()=>{
    if(reading.current||!video.current||!stream.current)return;reading.current=true;
    try{const code=await decodeBarcode(video.current);if(code&&stream.current)await foundCode(code)}catch(e:any){setMessage(e.message||"Kunne ikke starte strekkodeleseren.")}
    finally{reading.current=false}
   },800);
  }catch(e:any){stop();setCamera(null);setMessage(e.message||"Kameraet kunne ikke åpnes. Bruk Bilder.")}
  finally{setBusy(false)}
 }
 async function snap(){
  if(!video.current||!frame.current)return;
  if(camera==="barcode"){setBusy(true);try{const code=await decodeBarcode(video.current);if(code)await foundCode(code);else setMessage("Ingen kode funnet. Prøv nærmere og unngå gjenskinn.")}catch{setMessage("Kunne ikke lese strekkoden.")}finally{setBusy(false)}return}
  const image=cropVideo(video.current,frame.current);stop();setCamera(null);await identify(image);
 }
 return <div className="overlay center" onClick={close}><section className="dialog scan-dialog scan-clean" onClick={e=>e.stopPropagation()}>
 <header className="modal-header"><h2>Finn vin</h2><button className="iconbutton" aria-label="Lukk" onClick={close}><X/></button></header>
 <div className="scan-mode">{(["in","out"] as const).map(m=><button key={m} className={!wish&&mode===m?"active":""} onClick={()=>{job.current++;stop();setCamera(null);setBusy(false);setSearched(false);setMessage("");setWish(false);onMode(m)}}>{m==="in"?<Plus/>:<Minus/>}{m==="in"?"Inn":"Ut"}</button>)}<button className={wish?"active":""} onClick={()=>{stop();setCamera(null);setSearched(false);setMessage("");onMode("in");setWish(true)}}><Bookmark/> Ønsker</button></div>
 <AIReadingStatus/>
 <div className="capture-actions">
 <button disabled={busy} onClick={()=>void start("label")}><Camera/><span>Kamera</span></button>
 <label aria-disabled={busy}><ImagePlus/><span>Bilder</span><input disabled={busy} type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void filePhoto(f,"label")}}/></label>
 <button disabled={busy} onClick={()=>void start("barcode")}><ScanLine/><span>Strekkode</span></button>
 <button disabled={busy} onClick={()=>{stop();onMenu()}}><UtensilsCrossed/><span>Meny</span></button>
 </div>
 {camera&&<div className={"scanner-preview camera-"+camera}><video ref={video} autoPlay playsInline muted/><div className="scan-frame" ref={frame}/><button className="capture-btn" disabled={busy} onClick={()=>void snap()}><Camera size={20}/>{camera==="barcode"?"Les strekkode":"Ta bilde"}</button><button className="stop-camera" aria-label="Lukk kamera" onClick={()=>{job.current++;stop();setBusy(false);setCamera(null)}}><X/></button></div>}
 {!camera&&photo&&<div className="label-thumbnail"><img src={photo} alt="Etiketten du tok bilde av"/><button className="iconbutton" aria-label="Fjern bilde" onClick={()=>{job.current++;setBusy(false);setPhoto("");setLabelText("");setMessage("")}}><X size={18}/></button><span>{busy?"Leser etiketten …":"Etikettbilde"}</span></div>}
 {message&&<p className="scan-feedback" role="status" aria-live="polite">{message}</p>}
 <form className="unified-search" onSubmit={e=>{e.preventDefault();search()}}><Search size={19}/><input aria-label="Vinnavn, produsent eller årgang" placeholder={mode==="out"?"Søk i kjelleren":"Vin, produsent eller årgang"} value={query} maxLength={120} onChange={e=>{setQuery(e.target.value);setBarcode("");setSearched(false)}}/><button className="button primary" disabled={busy||query.trim().length<2}>Søk</button></form>
 {labelText&&<details className="ocr-details"><summary>Kontroller lest tekst</summary><p>{labelText}</p></details>}
 <details className="barcode-manual" open={manual} onToggle={e=>setManual(e.currentTarget.open)}><summary>Strekkode fra bilde eller tastatur</summary><label className="button outline file-button"><ImagePlus size={16}/> Hent strekkodebilde<input disabled={busy} type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void filePhoto(f,"barcode")}}/></label><form onSubmit={e=>{e.preventDefault();void foundCode(barcode)}}><input aria-label="EAN eller UPC" placeholder="EAN / UPC" inputMode="numeric" value={barcode} onChange={e=>setBarcode(e.target.value.replace(/\D/g,""))}/><button className="button outline" disabled={busy||!/^\d{8,14}$/.test(barcode)}>Finn</button></form></details>
 {!!local.length&&<div className="local-matches"><small>{mode==="out"?"I KJELLEREN":"DINE REGISTRERTE VINER"}</small>{local.map(w=><button key={w.id} onClick={()=>wish?onWish(w):onPick(w,barcode)}><WineIcon size={22}/><span><b>{w.name}</b><small>{w.producer} · {w.vintage||"Årgang ukjent"}</small></span><ChevronRight size={18}/></button>)}</div>}
 {mode==="out"&&query.length>1&&!local.length&&<p className="scan-feedback">Ingen treff blant flaskene dine. Rett navnet eller bruk en registrert strekkode.</p>}
 {barcodeMatch&&mode==="in"&&<div className="record-wine"><div><b>{barcodeMatch.name}</b><p>{barcodeMatch.vintage||"Årgang ukjent"} · Vinmonopolet</p><button className="button primary" onClick={()=>onNew(barcode,photo,barcodeMatch,wish)}>Bruk produkt og bekreft</button></div></div>}
 {mode==="in"&&searched&&<ExternalSearch key={searchId} hideInput autoSearch={searchId} query={query} onQuery={setQuery} onImport={match=>onNew(barcode,photo,match,wish)}/>}
 {!searched&&!photo&&!camera&&<p className="scan-hint">{mode==="in"?"Ta bilde av etiketten, hent et bilde eller søk på navn.":"Finn flasken du vil registrere ut av kjelleren."}</p>}
 {mode==="in"&&<button className="text-link manual-add" onClick={()=>onNew(barcode,photo,undefined,wish)}><Plus size={16}/> Legg til manuelt</button>}
 </section></div>
}

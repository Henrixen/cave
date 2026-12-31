"use client";
import {useEffect,useRef,useState} from "react";
import {Camera,ImagePlus,History,SwitchCamera,Zap,ZapOff} from "lucide-react";
import {cropVideo} from "../lib/label-reader";
import {decodeBarcode} from "../lib/barcode-reader";
export type CaptureKind="label"|"barcode"|"menu"|"receipt";
const modes:{id:CaptureKind;name:string}[]=[{id:"label",name:"Etikett"},{id:"barcode",name:"Strekkode"},{id:"menu",name:"Vinliste"},{id:"receipt",name:"Kvittering"}];
export default function ScanCamera({kind,onKind,onImage,onFile,onBarcode,onHistory,busy,documentsEnabled=true,pauseToken=0,autoStart=false}:{autoStart?:boolean;pauseToken?:number;documentsEnabled?:boolean;kind:CaptureKind;onKind:(kind:CaptureKind)=>void;onImage:(image:string)=>Promise<void>;onFile:(file:File)=>void;onBarcode:(code:string)=>Promise<void>;onHistory:()=>void;busy:boolean}){
 const video=useRef<HTMLVideoElement>(null),frame=useRef<HTMLDivElement>(null),viewport=useRef<HTMLDivElement>(null),stream=useRef<MediaStream|null>(null),generation=useRef(0),decoding=useRef(false),callbacks=useRef({onBarcode,onImage});callbacks.current={onBarcode,onImage};
 const [active,setActive]=useState(false),[opening,setOpening]=useState(false),[facing,setFacing]=useState<"environment"|"user">("environment"),[torch,setTorch]=useState(false),[canTorch,setCanTorch]=useState(false),[error,setError]=useState("");
 // Size the actual video plane from its native aspect ratio. This avoids
 // narrow/letterboxed first frames in iOS standalone Safari and makes the
 // preview and captured viewport use the same geometry.
 function fitVideo(){
  const player=video.current,host=viewport.current;if(!player||!host||!player.videoWidth||!player.videoHeight)return;
  const box=host.getBoundingClientRect();if(!box.width||!box.height)return;
  const scale=Math.max(box.width/player.videoWidth,box.height/player.videoHeight),width=Math.ceil(player.videoWidth*scale),height=Math.ceil(player.videoHeight*scale);
  Object.assign(player.style,{width:width+'px',height:height+'px',left:(box.width-width)/2+'px',top:(box.height-height)/2+'px',right:'auto',bottom:'auto',maxWidth:'none',maxHeight:'none',objectFit:'fill'});
 }
 useEffect(()=>{const player=video.current,host=viewport.current;player?.addEventListener('loadedmetadata',fitVideo);player?.addEventListener('resize',fitVideo);window.addEventListener('resize',fitVideo);const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(fitVideo):null;if(host)observer?.observe(host);return()=>{player?.removeEventListener('loadedmetadata',fitVideo);player?.removeEventListener('resize',fitVideo);window.removeEventListener('resize',fitVideo);observer?.disconnect()}},[]);
 function stop(){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current){video.current.pause();video.current.srcObject=null}}
 function suspend(){generation.current++;stop();setActive(false);setOpening(false);setTorch(false);setCanTorch(false)}
 useEffect(()=>{
  const hidden=()=>{if(document.visibilityState!=="visible")suspend()};
  document.addEventListener("visibilitychange",hidden);window.addEventListener("pagehide",suspend);
  const player=video.current as (HTMLVideoElement&{webkitExitFullscreen?:()=>void})|null;
  const fullscreen=()=>{player?.webkitExitFullscreen?.();suspend()};player?.addEventListener("webkitbeginfullscreen",fullscreen);
  return()=>{generation.current++;stop();document.removeEventListener("visibilitychange",hidden);window.removeEventListener("pagehide",suspend);player?.removeEventListener("webkitbeginfullscreen",fullscreen)};
 },[]);
 useEffect(()=>{if(pauseToken>0){generation.current++;stop();setActive(false);setOpening(false)}},[pauseToken]);
 async function start(nextFacing=facing){
  const id=++generation.current;stop();setOpening(true);setError("");setTorch(false);setCanTorch(false);setActive(false);
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error("Kameraet er ikke tilgjengelig her. Bruk Bilder.");
   const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:nextFacing},width:{ideal:1920},height:{ideal:1080}},audio:false});
   if(id!==generation.current){media.getTracks().forEach(t=>t.stop());return}
   stream.current=media;if(!video.current)throw Error("Kameraet kunne ikke vises.");
   const player=video.current;player.playsInline=true;player.muted=true;player.controls=false;player.setAttribute("playsinline","");player.setAttribute("webkit-playsinline","");player.disablePictureInPicture=true;player.srcObject=media;await player.play();fitVideo();
   if(id!==generation.current)return;
   setCanTorch(!!(media.getVideoTracks()[0]?.getCapabilities?.() as MediaTrackCapabilities&{torch?:boolean})?.torch);setActive(true);
  }catch(e:any){if(id===generation.current){stop();setError(e.message||"Kunne ikke åpne kameraet. Bruk Bilder.")}}
  finally{if(id===generation.current)setOpening(false)}
 }
 useEffect(()=>{if(autoStart)void start();},[]);
 useEffect(()=>{
  if(!active||kind!=="barcode"||busy)return;
  const timer=setInterval(async()=>{
   if(decoding.current||!stream.current||!video.current)return;decoding.current=true;const id=generation.current;
   try{const code=await decodeBarcode(video.current);if(code&&id===generation.current&&stream.current){generation.current++;stop();setActive(false);await callbacks.current.onBarcode(code)}}catch{if(id===generation.current)setError("Kunne ikke lese strekkoden. Prøv et nærbilde.")}
   finally{decoding.current=false}
  },800);return()=>clearInterval(timer);
 },[active,kind,busy]);
 async function capture(){
  if(busy||opening||decoding.current)return;if(!active){await start();return}
  if(!video.current||!viewport.current)return;decoding.current=true;const id=generation.current;
  try{
   if(kind==="barcode"){
    const code=await decodeBarcode(video.current);if(id!==generation.current)return;
    if(!code){setError("Ingen kode funnet. Hold alle strekene i rammen og unngå gjenskinn.");return}
    generation.current++;stop();setActive(false);await callbacks.current.onBarcode(code);
   }else{
    const image=cropVideo(video.current,viewport.current);generation.current++;stop();setActive(false);await callbacks.current.onImage(image);
   }
  }catch(e:any){setError(e.message||"Kunne ikke ta bildet.")}
  finally{decoding.current=false}
 }
 async function light(){const track=stream.current?.getVideoTracks()[0];if(!track)return;try{await track.applyConstraints({advanced:[{torch:!torch} as MediaTrackConstraintSet]});setTorch(!torch)}catch{setError("Denne nettleseren støtter ikke kameralyset.")}}
 return <div className={"scan-camera-shell "+(active?"camera-active":"")}>
 <div ref={viewport} className={"scan-optical scan-optical-"+kind}><video ref={video} playsInline muted controls={false} disablePictureInPicture disableRemotePlayback controlsList="nofullscreen noremoteplayback" aria-hidden="true"/>{!active&&<div className="scan-camera-empty"><Camera size={36}/><b>{opening?"Åpner kamera …":"Finn din neste vin"}</b><span>{kind==="label"?"Fyll rammen med etiketten":kind==="barcode"?"Hold strekkoden vannrett":kind==="menu"?"Fyll rammen med vinlisten":"Fyll rammen med kvitteringen"}</span><small>{error?"Du kan også velge et bilde fra biblioteket":"Kameraet starter her"}</small></div>}{active&&<div ref={frame} className="scan-optical-frame" aria-hidden="true"/>}
 <div className="scan-camera-tools"><button disabled={!active||opening||busy} aria-label="Bytt mellom front- og bakkamera" onClick={()=>{const next=facing==="environment"?"user":"environment";setFacing(next);void start(next)}}><SwitchCamera/></button>{canTorch&&<button disabled={busy} onClick={()=>void light()} aria-label={torch?"Slå av kameralyset":"Slå på kameralyset"}>{torch?<Zap/>:<ZapOff/>}</button>}</div></div>
 <div className="capture-kind" role="group" aria-label="Hva vil du skanne?">{modes.filter(m=>documentsEnabled||m.id==="label"||m.id==="barcode").map(m=><button key={m.id} disabled={busy||opening} aria-pressed={kind===m.id} onClick={()=>{generation.current++;decoding.current=false;setError("");onKind(m.id)}}>{m.name}</button>)}</div>
 {error&&<p className="scan-camera-error" role="status">{error}</p>}
 <div className="scan-shutter-row"><label className="scan-image-picker"><ImagePlus/><span>Bilder</span><input disabled={busy||opening} type="file" accept="image/jpeg,image/png,image/heic,image/heif,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file){generation.current++;stop();setActive(false);onFile(file)}}}/></label><button className="scan-shutter" disabled={busy||opening} title={active?"Ta bilde":"Åpne kamera"} aria-label={active?kind==="barcode"?"Les strekkode":"Ta bilde":"Åpne kamera"} onClick={()=>void capture()}><span>{!active&&<Camera size={24}/>}</span></button><button disabled={busy||opening} className="scan-history-open" onClick={()=>{generation.current++;stop();setActive(false);onHistory()}}><History/><span>Historikk</span></button></div>
 </div>
}

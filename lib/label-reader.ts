"use client";
import {clientScript} from "./client-script";
function engine(){return clientScript("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js","Tesseract")}
export function cleanLabelText(text:string){
 const lines=text.split("\n").map(x=>x.replace(/(?:\b[\p{L}]\s+){3,}[\p{L}]\b/gu,m=>m.replace(/\s/g,"")).replace(/[^\p{L}\p{N}'’ -]/gu," ").replace(/\s+/g," ").replace(/^[ -]+|[ -]+$/g,"").trim())
 .filter(x=>x.length>2&&!/grand vin|appellation|contr[oô]l[eé]e|mis en|bouteille|product of|alcool|alcohol|750|75 cl|contains|sulfite|recoltant|récoltant|proprietaire/i.test(x));
 return [...new Set(lines)].slice(0,6).join(" ").slice(0,110).trim();
}
function preparedImage(image:HTMLImageElement,angle:number,contrast:boolean){
 const c=document.createElement("canvas"),scale=Math.min(2,2200/Math.max(image.width,image.height));
 const w=Math.round(image.width*scale),h=Math.round(image.height*scale);
 c.width=angle%180?h:w;c.height=angle%180?w:h;
 const ctx=c.getContext("2d",{willReadFrequently:true})!;
 ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
 ctx.translate(c.width/2,c.height/2);ctx.rotate(angle*Math.PI/180);
 if(contrast)ctx.filter="grayscale(1) contrast(1.5) brightness(1.12)";
 ctx.drawImage(image,-w/2,-h/2,w,h);return c;
}
export async function readLabel(image:string,progress:(message:string)=>void,documentMode=false){
 let worker:any;
 try{
  progress("Laster etikettleser …");
  const api=await engine();
  worker=await api.createWorker("eng",1,{
   workerPath:"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
   corePath:"https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1",
   logger:(m:any)=>{if(m.status==="recognizing text")progress("Leser etiketten … "+Math.round(m.progress*100)+" %")}
  });
  const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=reject;img.src=image});
  await worker.setParameters({tessedit_pageseg_mode:"11"});
  let best:any=await worker.recognize(preparedImage(img,0,true));
  if(!documentMode){
   progress("Forbedrer lesingen …");
   await worker.setParameters({tessedit_pageseg_mode:"6"});
   const second=await worker.recognize(preparedImage(img,0,false));
   const score=(r:any)=>Number(r.data.confidence||0)+Math.min(25,cleanLabelText(String(r.data.text||"")).length/3);
   if(score(second)>score(best))best=second;
   if(Number(best.data.confidence)<55){
    const rotated=await worker.recognize(preparedImage(img,90,true));if(score(rotated)>score(best))best=rotated;
   }
  }
  const text=String(best.data.text||"");
  if(documentMode)return {text,query:"",confidence:Number(best.data.confidence||0)};
  const query=cleanLabelText(text);
  if(query.length<3)throw Error("Kunne ikke lese navnet. Prøv et nærbilde rett mot etiketten.");
  return {text,query,confidence:Number(best.data.confidence||0)};
 }finally{if(worker)await worker.terminate()}
}
export function cropVideo(video:HTMLVideoElement,frame:HTMLElement){
 const box=video.getBoundingClientRect(),area=frame.getBoundingClientRect();
 if(!video.videoWidth||!video.videoHeight||!box.width||!box.height)throw Error("Vent til kamerabildet er klart.");
 const scale=Math.max(box.width/video.videoWidth,box.height/video.videoHeight);
 const sx=(area.left-box.left+(video.videoWidth*scale-box.width)/2)/scale;
 const sy=(area.top-box.top+(video.videoHeight*scale-box.height)/2)/scale;
 const sw=area.width/scale,sh=area.height/scale;
 const canvas=document.createElement("canvas"),ratio=Math.min(1,1600/sw);
 canvas.width=Math.round(sw*ratio);canvas.height=Math.round(sh*ratio);
 canvas.getContext("2d")!.drawImage(video,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
 return canvas.toDataURL("image/jpeg",.9);
}

"use client";
let loading:Promise<any>|undefined;
function engine():Promise<any>{
 if((window as any).Tesseract)return Promise.resolve((window as any).Tesseract);
 return loading??=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  script.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  script.onload=()=>resolve((window as any).Tesseract);
  script.onerror=()=>{loading=undefined;script.remove();reject(Error("Kunne ikke laste etikettleseren. Søk på navn."))};
  document.head.appendChild(script);
 });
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
  const result=await worker.recognize(image);
  const text=String(result.data.text||"");
  if(documentMode)return {text,query:""};
  const lines=text.split("\n").map(x=>x.replace(/[^\p{L}\p{N}'’ -]/gu," ").replace(/\s+/g," ").trim())
   .filter(x=>x.length>2&&!/grand vin|appellation|controlee|contrôlée|mis en|bouteille|produit|product of|alcool|alcohol|750|75 cl|contains|sulfite|recoltant|récoltant|proprietaire/i.test(x));
  const names=lines.filter(x=>/\p{L}{3}/u.test(x)).slice(0,4);
  const query=names.join(" ").slice(0,110).trim();
  if(query.length<3)throw Error("Kunne ikke lese vinnavnet. Ta et nærmere bilde av etiketten eller skriv navnet.");
  return {text,query};
 }finally{if(worker)await worker.terminate()}
}
export function cropVideo(video:HTMLVideoElement,frame:HTMLElement){
 const box=video.getBoundingClientRect(),area=frame.getBoundingClientRect();
 const scale=Math.max(box.width/video.videoWidth,box.height/video.videoHeight);
 const sx=(area.left-box.left+(video.videoWidth*scale-box.width)/2)/scale;
 const sy=(area.top-box.top+(video.videoHeight*scale-box.height)/2)/scale;
 const sw=area.width/scale,sh=area.height/scale;
 const canvas=document.createElement("canvas"),ratio=Math.min(1,1600/sw);
 canvas.width=Math.round(sw*ratio);canvas.height=Math.round(sh*ratio);
 canvas.getContext("2d")!.drawImage(video,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
 return canvas.toDataURL("image/jpeg",.9);
}

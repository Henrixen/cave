"use client";
import {clientScript} from "./client-script";
import {readEAN} from "../app/ean";
export async function decodeBarcode(source:HTMLVideoElement|HTMLImageElement){
 const width="videoWidth" in source?source.videoWidth:source.naturalWidth;
 const height="videoHeight" in source?source.videoHeight:source.naturalHeight;
 if(!width||!height)return "";
 const D=(window as any).BarcodeDetector;
 if(D){try{const r=await new D({formats:["ean_13","ean_8","upc_a","upc_e"]}).detect(source);if(r[0]?.rawValue)return String(r[0].rawValue)}catch{}}
 const c=document.createElement("canvas"),simple=readEAN(source,c);if(simple)return simple;
 const api=await clientScript("https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js","ZXingBrowser");
 const reader=new api.BrowserMultiFormatOneDReader();
 // Try all rotations: phone photos need not be horizontally aligned.
 for(const angle of [0,90,270,180]){
  const scale=Math.min(1,2000/Math.max(width,height)),w=Math.round(width*scale),h=Math.round(height*scale);
  c.width=angle%180?h:w;c.height=angle%180?w:h;
  const ctx=c.getContext("2d",{willReadFrequently:true})!;
  ctx.translate(c.width/2,c.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(source,-w/2,-h/2,w,h);
  try{const result=reader.decodeFromCanvas(c);if(result?.getText())return result.getText()}catch{}
 }
 return "";
}

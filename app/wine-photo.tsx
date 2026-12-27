"use client";
import {useEffect,useState,type ImgHTMLAttributes} from "react";
import {authFetch} from "../lib/supabase-browser";
import {removeWhiteBorder} from "../lib/bottle-cutout";
const cached=new Map<string,Promise<string>>();
async function cutout(src:string){
 let blob:Blob;
 const product=src.match(/^https:\/\/bilder\.vinmonopolet\.no\/cache\/[\w-]+\/(\d{1,12})-1\.(?:jpg|png)(?:\?.*)?$/i);
 const response=product?await authFetch('/api/wine-images?id='+product[1]+'&render=1'):await fetch(src,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok)throw Error('Photo unavailable');blob=await response.blob();if(blob.size>4000000||!blob.type.startsWith('image/'))return src;
 const url=URL.createObjectURL(blob),image=new Image();
 try{await new Promise<void>((ok,no)=>{image.onload=()=>ok();image.onerror=no;image.src=url});const scale=Math.min(1,1000/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(image.naturalWidth*scale);canvas.height=Math.round(image.naturalHeight*scale);const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)return src;ctx.drawImage(image,0,0,canvas.width,canvas.height);const data=ctx.getImageData(0,0,canvas.width,canvas.height);if(!removeWhiteBorder(data.data,canvas.width,canvas.height))return src;ctx.putImageData(data,0,0);return canvas.toDataURL('image/png')}
 finally{URL.revokeObjectURL(url)}
}
export default function WinePhoto({src,removeBackground=true,...props}:Omit<ImgHTMLAttributes<HTMLImageElement>,'src'>&{src:string;removeBackground?:boolean}){
 const process=removeBackground&&!src.startsWith("https://www.winevery.com/wine-images/");
 const [processed,setProcessed]=useState<{src:string;url:string}|null>(null);
 useEffect(()=>{let active=true;if(!process)return;let task=cached.get(src);if(!task){task=cutout(src).catch(()=>src);cached.set(src,task);if(cached.size>60)cached.delete(cached.keys().next().value!)}task.then(url=>{if(active)setProcessed({src,url})});return()=>{active=false}},[src,process]);
 return <img {...props} src={process&&processed?.src===src?processed.url:src}/>;
}

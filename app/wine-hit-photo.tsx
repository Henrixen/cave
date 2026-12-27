"use client";
import WinePhoto from "./wine-photo";
import {useEffect,useRef,useState} from "react";
import {Wine as WineIcon} from "lucide-react";
import {brokenWineImage} from "../lib/wine-details";
import type {WineMatch} from "./wine-data";
export default function WineHitPhoto({match,reference,onVisible,onBroken,requestKey}:{match:WineMatch;reference?:string;onVisible:(match:WineMatch)=>Promise<void>;onBroken?:(match:WineMatch,url:string)=>void;requestKey:string}){
 const [failed,setFailed]=useState<string[]>([]),[loading,setLoading]=useState(false),node=useRef<HTMLSpanElement>(null),callback=useRef(onVisible);callback.current=onVisible;
 const image=match.bottleImage,src=[image,reference].find((value):value is string=>!!value&&!failed.includes(value));
 useEffect(()=>setFailed([]),[image,reference]);
 useEffect(()=>{
  if(match.imageChecked||!node.current)return;
  let active=true,started=false;
  const load=()=>{if(started)return;started=true;setLoading(true);void callback.current(match).catch(()=>{}).finally(()=>{if(active)setLoading(false)})};
  if(typeof IntersectionObserver==="undefined"){load();return()=>{active=false}}
  const observer=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();load()}},{rootMargin:"80px 0px"});observer.observe(node.current);
  return()=>{active=false;observer.disconnect()};
 },[match.external.provider,match.external.id,image,match.imageChecked,requestKey]);
 return <span ref={node} className={"hit-photo "+(loading?"is-loading":"")} aria-busy={loading}>
 {src?<WinePhoto src={src} removeBackground={src===image} alt={src===image?match.name:"Ditt etikettbilde – referanse"} loading="lazy" referrerPolicy="no-referrer" onError={()=>{setFailed(values=>[...values,src]);if(src===image){onBroken?.(match,src);void brokenWineImage(match.imageSource?{...match.imageSource,at:match.external.at}:match.external,src).catch(()=>{})}}}/>:<WineIcon size={26}/>}
 {src&&src===reference&&src!==image&&<em>Ditt bilde</em>}
 </span>
}

"use client";
import {readLabel} from "./label-reader";
import {authFetch} from "./supabase-browser";
export async function recognizeLabel(image:string,progress:(m:string)=>void){
 if(localStorage.getItem("cave-label-ai")==="on"){
  progress("Leser etiketten med AI …");
  try{
   const r=await authFetch("/api/identify-label",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image})});
   const d=await r.json();if(r.ok)return d as {query:string;text:string;confidence:number};
   progress((d.error||"AI utilgjengelig.")+" Prøver tekstlesing …");
  }catch{progress("AI utilgjengelig. Prøver tekstlesing …")}
 }
 return readLabel(image,progress);
}

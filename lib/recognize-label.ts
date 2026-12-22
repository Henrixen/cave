"use client";
import {readLabel} from "./label-reader";
import {authFetch} from "./supabase-browser";
export type LabelReading={query:string;text:string;confidence:number;method:"vision"|"ocr";vintage?:number|null;producer?:string;wine?:string};
export async function recognizeLabel(image:string,progress:(m:string)=>void):Promise<LabelReading>{
 if(localStorage.getItem("cave-label-ai")==="on"){
  progress("Leser etiketten med AI …");
  let r:Response;
  try{r=await authFetch("/api/identify-label",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image})})}
  catch{throw Error("Kunne ikke nå AI-lesingen. Kontroller forbindelsen eller bruk Test AI. Vanlig tekstlesing ble ikke startet.")}
  const d=await r.json().catch(()=>null);
  if(!r.ok)throw Error((d?.error||"AI-endepunktet svarte ikke som forventet. Kontroller at siste oppdatering er lastet opp.")+(d?.code?" ["+d.code+"]":""));
  if(d?.method!=="vision"||typeof d.query!=="string")throw Error("Uventet svar fra AI-lesingen. Ingen automatisk søking startet.");
  return d as LabelReading;
 }
 return {...await readLabel(image,progress),method:"ocr"};
}

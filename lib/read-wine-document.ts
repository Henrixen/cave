"use client";
import {authFetch} from "./supabase-browser";
import {readLabel} from "./label-reader";
import {validVintage} from "../app/wine-data";
export type DocumentWine={query:string;vintage:number;quantity:number|null;unitPrice:number|null;currency:string};
export function cleanDocumentWine(raw:any):DocumentWine|null{
 if(typeof raw?.query!=="string"||raw.query.trim().length<3)return null;
 const quantity=typeof raw.quantity==="number"&&Number.isInteger(raw.quantity)&&raw.quantity>=1&&raw.quantity<=999?raw.quantity:null;
 const unitPrice=typeof raw.unitPrice==="number"&&Number.isFinite(raw.unitPrice)&&raw.unitPrice>=0&&raw.unitPrice<=1000000?raw.unitPrice:null;
 return {query:raw.query.trim().slice(0,120),vintage:validVintage(raw.vintage)||0,quantity,unitPrice,currency:typeof raw.currency==="string"&&/^[A-Z]{3}$/.test(raw.currency)?raw.currency:""};
}
export async function readWineDocument(image:string,kind:"menu"|"receipt",progress:(message:string)=>void):Promise<DocumentWine[]>{
 if(localStorage.getItem("cave-label-ai")==="on"){
  progress(kind==="receipt"?"Leser vinlinjene på kvitteringen med AI …":"Leser vinlisten med AI …");
  const response=await authFetch("/api/identify-label",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({image,kind})});
  const data=await response.json();if(!response.ok)throw Error((data.error||"Kunne ikke lese bildet.")+(data.code?" ["+data.code+"]":""));
  if(!Array.isArray(data.items))throw Error("Ugyldig svar fra bildelesingen.");
  return data.items.map(cleanDocumentWine).filter((x:DocumentWine|null):x is DocumentWine=>!!x).slice(0,30);
 }
 if(kind==="receipt")throw Error("Slå på AI-lesing i Innstillinger for å tolke antall og pris fra kvitteringen. Du kan også fylle inn vinlinjene manuelt.");
 const result=await readLabel(image,progress,true);
 return [...new Set(result.text.split("\n").map(x=>x.replace(/[€£$]|\bNOK\b/gi,"").replace(/\s+\d+[.,]?\d*\s*$/,"").trim()).filter(x=>/[a-zA-ZÀ-ÿ]{3}/.test(x)&&x.length>=8&&x.length<=120))].slice(0,30).map(query=>({query,vintage:0,quantity:null,unitPrice:null,currency:""}));
}

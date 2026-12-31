"use client";
import {createClient} from "@supabase/supabase-js";
import {supabaseUrl,publishableKey} from "./config";
import {safeWineImageURL} from "./wine-details";
import {supabaseBrowser} from "./supabase-browser";
import {wines,type State,type Wine} from "../app/data";

const uploaded=new Map<string,string>();
const signed=new Map<string,{url:string;expires:number}>();
export const isStoragePhoto=(p?:string)=>!!p&&p.startsWith("cavephoto:");
function safeSource(w:Wine):Wine{
 w={...w,bottleImage:safeWineImageURL(w.bottleImage),sources:w.sources?.map(x=>({provider:x.provider,id:x.id,vintage:x.vintage,at:x.at}))};
 const x=w.external;
 return x?{...w,external:{provider:x.provider,id:x.id,vintage:x.vintage,at:x.at}}:w;
}
async function persistPhoto(w:Wine,userId:string):Promise<Wine>{
 w=safeSource(w);
 if(!w.photo)return w;
 if(isStoragePhoto(w.photo)){
  if(!w.photo.startsWith("cavephoto:"+userId+"/"))throw Error("Et bilde tilhører en annen konto. Importer et bilde fra en bærbar sikkerhetskopi.");
  return w;
 }
 if(!/^data:image\/(jpeg|png|webp);base64,/i.test(w.photo))return {...w,photo:undefined};
 const key=userId+":"+w.id+":"+w.photo;
 const prev=uploaded.get(key);if(prev)return {...w,photo:"cavephoto:"+prev};
 const blob=await (await fetch(w.photo)).blob();
 if(blob.size>10*1024*1024)throw Error("Etikettbildet er for stort.");
 const ext=blob.type==="image/png"?"png":blob.type==="image/webp"?"webp":"jpg";
 const path=userId+"/"+crypto.randomUUID()+"."+ext;
 const {error}=await supabaseBrowser().storage.from("cave_photos").upload(path,blob,{contentType:blob.type,upsert:false});
 if(error)throw Error("Kunne ikke lagre etikettbilde: "+error.message);
 uploaded.set(key,path);
 return {...w,photo:"cavephoto:"+path};
}
export async function photoUrl(photo:string){
 if(!isStoragePhoto(photo))return /^data:image\/(jpeg|png|webp);base64,/i.test(photo)?photo:"";
 const path=photo.slice(10),cached=signed.get(path);
 if(cached&&cached.expires>Date.now())return cached.url;
 const {data,error}=await supabaseBrowser().storage.from("cave_photos").createSignedUrl(path,3600);
 if(error||!data)return "";
 signed.set(path,{url:data.signedUrl,expires:Date.now()+3000000});return data.signedUrl;
}
export type CellarSnapshot={state:State|null;revision:number};
export async function readCellar(userId:string,accessToken?:string):Promise<CellarSnapshot>{
 // A read-only bootstrap request can use the session just verified by our
 // server while the browser SDK installs it. Supabase still enforces RLS.
 // The scoped client is discarded; no token or private data is persisted.
 const client=accessToken?createClient(supabaseUrl,publishableKey,{accessToken:async()=>accessToken}):supabaseBrowser();
 const {data,error}=await client.from("cave_app_state").select("state,revision").eq("user_id",userId).maybeSingle();
 if(error)throw Error(error.message);
 return {state:(data?.state as State)??null,revision:data?.revision??0};
}
export async function writeCellar(state:State,revision:number,userId:string){
 // Images are stored privately, rather than embedding base64 in Postgres.
 const custom=await Promise.all(state.custom.map(w=>persistPhoto(w,userId)));
 const scans=await Promise.all((state.scans||[]).slice(0,150).map(async scan=>{if(!scan.photo)return scan;const stored=await persistPhoto({id:scan.id,photo:scan.photo} as Wine,userId);return {...scan,photo:stored.photo}}));
 const next={...state,custom,scans};
 const profiles=new Map<string,Wine>([...wines,...custom].map(w=>[w.id,w]));
 const referenced=new Set([...custom.map(w=>w.id),...state.inventory.map(e=>e.id),...state.wishlist]);
 const selected=[...referenced].map(id=>{const w=profiles.get(id);if(!w)throw Error("Ukjent vin i registeret: "+id);return safeSource(w)});
 const {data,error}=await supabaseBrowser().rpc("cave_save_app_state",{p_state:next,p_profiles:selected,p_revision:revision});
 if(error)throw Error(error.message);
 if(typeof data!=="number")throw Error("Ugyldig svar fra databasen");
 return {revision:data,state:next};
}
export async function exportCellar(state:State):Promise<State>{
 async function portablePhoto(photo?:string){
  if(!photo||!isStoragePhoto(photo))return photo;
  const url=await photoUrl(photo);if(!url)throw Error("Kunne ikke hente et bilde til sikkerhetskopien.");
  const response=await fetch(url);if(!response.ok)throw Error("Kunne ikke eksportere et bilde.");
  const blob=await response.blob();
  return new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob)});
 }
 const custom=await Promise.all(state.custom.map(async w=>({...w,photo:await portablePhoto(w.photo)})));
 const scans=await Promise.all((state.scans||[]).map(async scan=>({...scan,photo:await portablePhoto(scan.photo)})));
 return {...state,custom,scans};
}

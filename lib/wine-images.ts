"use client";
import {wineveryImageURL} from "./provider-images";
import {sameWine} from "./wine-search";
import {authFetch} from "./supabase-browser";
import {wineDetail,cachedWineImage} from "./wine-details";
import type {WineMatch} from "../app/wine-data";
const checks=new Map<string,Promise<boolean>>();
export async function fetchWineImage(match:WineMatch,force=false):Promise<WineMatch>{
 const source=match.imageSource||match.external;
 if(source.provider==="winevery"){
  const image=match.bottleImage||wineveryImageURL(source.id);
  if(image)return {...match,bottleImage:image,imageChecked:true};
 }
 if(source.provider==="vinmonopolet"){
  const id=source.id;
  if(force)checks.delete(id);
  let check=checks.get(id);
  if(!check){check=authFetch("/api/wine-images?id="+encodeURIComponent(id)).then(async response=>{const value=await response.json();if(!response.ok)throw Error(value.error);return value.available===true});checks.set(id,check);check.catch(()=>checks.delete(id))}
  const exists=await check;
  return {...match,bottleImage:exists?"https://bilder.vinmonopolet.no/cache/515x515-0/"+id.replace(/^0+/,"")+"-1.jpg":undefined,imageChecked:true};
 }
 if(match.bottleImage&&!force)return {...match,imageChecked:true};
 if(!force){const cached=await cachedWineImage(match.external);if(cached.known)return {...match,bottleImage:cached.url||undefined,imageChecked:true};if(cached.blocked)throw Error("Databasegrensen er nådd.")}
 const detail=await wineDetail(match.external,{force});if(!sameWine(match,detail.match))throw Error("Vinprofilen samsvarer ikke med treffet.");return {...detail.match,imageChecked:true};
}

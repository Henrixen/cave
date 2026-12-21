"use client";
const scripts=new Map<string,Promise<any>>();
export function clientScript(url:string,globalName:string):Promise<any>{
 if((window as any)[globalName])return Promise.resolve((window as any)[globalName]);
 if(scripts.has(url))return scripts.get(url)!;
 const promise=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  const fail=()=>{clearTimeout(timer);script.remove();scripts.delete(url);reject(Error("Kunne ikke laste bildeverktøyet. Kontroller nettet og prøv igjen."))};
  const timer=setTimeout(fail,20000);script.src=url;
  script.onload=()=>{clearTimeout(timer);const api=(window as any)[globalName];api?resolve(api):fail()};
  script.onerror=fail;document.head.appendChild(script);
 });
 scripts.set(url,promise);return promise;
}

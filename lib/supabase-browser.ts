"use client";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {supabaseUrl,publishableKey} from "./config";
let singleton:SupabaseClient|undefined;
export function supabaseBrowser(){
 if(singleton)return singleton;
 const client=createClient(supabaseUrl,publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}});
 // The UI can open with the server-verified session before SDK installation
 // finishes. Every SDK token read (including REST/storage) must wait for it.
 const install=client.auth.setSession.bind(client.auth),read=client.auth.getSession.bind(client.auth);
 let pending:ReturnType<typeof install>|null=null;
 client.auth.setSession=(tokens)=>{
  const next=install(tokens);pending=next;
  void next.then(()=>{if(pending===next)pending=null},()=>{if(pending===next)pending=null});
  return next;
 };
 client.auth.getSession=async()=>{
  if(pending){const result=await pending;if(result.error)throw result.error}
  return read();
 };
 return singleton=client;
}
export async function authFetch(url:string,init:RequestInit={}){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 if(!session)throw Error("Logg inn på nytt.");
 const headers=new Headers(init.headers);headers.set("Authorization","Bearer "+session.access_token);
 return fetch(url,{...init,headers,cache:"no-store"});
}

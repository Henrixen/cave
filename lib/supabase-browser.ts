"use client";
import {createClient,type SupabaseClient} from "@supabase/supabase-js";
import {supabaseUrl,publishableKey} from "./config";
let singleton:SupabaseClient|undefined;
export function supabaseBrowser(){return singleton??=createClient(supabaseUrl,publishableKey,{auth:{persistSession:false,autoRefreshToken:true,detectSessionInUrl:false}})}
export async function authFetch(url:string,init:RequestInit={}){
 const {data:{session}}=await supabaseBrowser().auth.getSession();
 if(!session)throw Error("Logg inn på nytt.");
 const headers=new Headers(init.headers);headers.set("Authorization","Bearer "+session.access_token);
 return fetch(url,{...init,headers,cache:"no-store"});
}

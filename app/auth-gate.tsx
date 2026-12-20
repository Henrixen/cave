"use client";
import {useEffect,useState} from "react";
import type {Session} from "@supabase/supabase-js";
import {Wine,LogIn,Lock,LoaderCircle} from "lucide-react";
import {supabaseBrowser} from "../lib/supabase-browser";
import Cave from "./cave";
export default function AuthGate(){
 const [session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{const s=supabaseBrowser();let active=true;s.auth.getSession().then(({data,error})=>{if(!active)return;setSession(data.session);setLoading(false);if(error)setError("Kunne ikke gjenopprette økten. Logg inn på nytt.")}).catch(()=>{if(active){setLoading(false);setError("Kunne ikke koble til Supabase.")}});const {data:{subscription}}=s.auth.onAuthStateChange((_event,next)=>{if(active){setSession(next);setLoading(false)}});return()=>{active=false;subscription.unsubscribe()}},[]);
 async function login(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");try{const {error,data}=await supabaseBrowser().auth.signInWithPassword({email:email.trim(),password});if(error)throw error;setSession(data.session);setPassword("")}catch{setError("Innlogging mislyktes. Kontroller e-post, passord og tilkobling.")}finally{setBusy(false)}}
 async function logout(){const {error}=await supabaseBrowser().auth.signOut();if(error)throw error;setSession(null)}
 if(session)return <Cave key={session.user.id} userId={session.user.id} email={session.user.email||""} onLogout={logout}/>;
 return <main className="auth-screen"><div className="auth-card"><div className="auth-logo"><div className="brandmark"><Wine size={26}/></div><strong>cave<span>.</span></strong></div><h1>Min vinkjeller</h1><p>Din samling, tilgjengelig på alle enheter.</p>{loading?<div className="auth-loading"><LoaderCircle size={20}/> Kobler til …</div>:<form onSubmit={login}><label>E-post<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="E-postadresse"/></label><label>Passord<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Passord"/></label>{error&&<p className="db-error">{error}</p>}<button className="button primary full" type="submit" disabled={busy}><LogIn size={18}/> {busy?"Logger inn…":"Logg inn"}</button></form>}<div className="auth-footer"><Lock size={16}/> Privat tilgang · Supabase</div></div></main>
}

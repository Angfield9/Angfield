"use client";
import {useState} from "react";
import {createClient} from "@/lib/supabase/client";
import {useRouter} from "next/navigation";
export default function LoginForm({notAuthorized}:{notAuthorized:boolean}){
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false); const router=useRouter();
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");const db=createClient();const {error}=await db.auth.signInWithPassword({email:email.trim(),password});setBusy(false);if(error){setError("Sign-in failed. Check your credentials or contact the site owner.");return;}router.replace("/admin");router.refresh();}
 return <div className="container" style={{maxWidth:440,paddingTop:72}}><div className="card" style={{padding:28}}><h1>Owner sign in</h1><p className="muted">Authorised accounts only. Multi-factor authentication is required.</p><form onSubmit={submit}><label className="label" htmlFor="email">Email</label><input id="email" className="field" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required maxLength={254}/><label className="label" htmlFor="password">Password</label><input id="password" className="field" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/><p role="alert" style={{color:"crimson"}}>{error||(notAuthorized&&"This account is not authorised to manage the website.")}</p><button className="btn" disabled={busy} style={{width:"100%"}}>{busy?"Signing in…":"Sign in securely"}</button></form></div></div>
}

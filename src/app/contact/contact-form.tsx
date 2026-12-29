"use client";
import {useState} from "react";
import {Turnstile} from "@marsidev/react-turnstile";
export default function ContactForm(){const [token,setToken]=useState("");const [error,setError]=useState("");const siteKey=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||"";return <form action="/api/contact" method="post" onSubmit={e=>{if(!token){e.preventDefault();setError("Please complete the security check before sending.");}}}>
<label className="label" htmlFor="name">Name</label><input id="name" className="field" name="name" autoComplete="name" required minLength={2} maxLength={100}/>
<label className="label" htmlFor="phone">Phone</label><input id="phone" className="field" name="phone" type="tel" autoComplete="tel" required minLength={5} maxLength={30}/>
<label className="label" htmlFor="email">Email</label><input id="email" className="field" name="email" type="email" autoComplete="email" maxLength={160}/>
<label className="label" htmlFor="message">Message</label><textarea id="message" className="field" name="message" required minLength={10} maxLength={3000} rows={6}/>
<input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{position:"absolute",left:"-9999px",width:1,height:1}}/>
{siteKey?<><Turnstile siteKey={siteKey} onSuccess={setToken} onExpire={()=>setToken("")} onError={()=>{setToken("");setError("Security verification failed. Please refresh and try again.");}}/><input type="hidden" name="turnstileToken" value={token}/></>:<p role="alert">The contact form is temporarily unavailable until the site owner configures Turnstile.</p>}
{error&&<p role="alert" style={{color:"crimson"}}>{error}</p>}<button className="btn" type="submit" disabled={!siteKey}>Send Message</button></form>}

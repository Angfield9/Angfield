"use client";
import {useEffect,useState} from "react";
export function PwaRegister(){const [prompt,setPrompt]=useState<any>(null);const [installed,setInstalled]=useState(false);
 useEffect(()=>{if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});
 const handler=(e:Event)=>{e.preventDefault();setPrompt(e)};const done=()=>setInstalled(true);
 window.addEventListener("beforeinstallprompt",handler);window.addEventListener("appinstalled",done);
 return()=>{window.removeEventListener("beforeinstallprompt",handler);window.removeEventListener("appinstalled",done)}},[]);
 if(!prompt||installed)return null;return <button className="btn" style={{position:"fixed",left:16,bottom:16,zIndex:40}} onClick={async()=>{await prompt.prompt();setPrompt(null)}}>Install App</button>}

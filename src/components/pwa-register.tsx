"use client";
import {useEffect,useState} from "react";
export function PwaRegister(){const [prompt,setPrompt]=useState<any>(null);const [installed,setInstalled]=useState(false);
 useEffect(()=>{if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{});
 const handler=(e:Event)=>{e.preventDefault();setPrompt(e)};const done=()=>setInstalled(true);
 window.addEventListener("beforeinstallprompt",handler);window.addEventListener("appinstalled",done);
 return()=>{window.removeEventListener("beforeinstallprompt",handler);window.removeEventListener("appinstalled",done)}},[]);
 if(!prompt||installed)return null;return <button className="fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-3 z-[7] rounded-[30px] bg-primary px-4 py-[11px] font-bold text-white" onClick={async()=>{await prompt.prompt();setPrompt(null)}}>Install App</button>}

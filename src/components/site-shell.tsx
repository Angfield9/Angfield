import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export async function SiteShell({children}:{children:React.ReactNode}) {
 const db=await createClient();
 const {data:pages}=await db.from("pages").select("title,slug").eq("is_published",true).order("menu_order");
 const {data:settings}=await db.from("settings").select("key,value");
 const s=Object.fromEntries((settings||[]).map(x=>[x.key,x.value]));
 const phone=String(s.whatsapp||"").replace(/\D/g,"");
 return <><header className="nav"><div className="container navinner"><Link href="/" style={{fontWeight:900,color:"#10243a",fontSize:20,display:"inline-flex",alignItems:"center",gap:10}}>{s.logo_url?<img src={String(s.logo_url)} alt={String(s.company_name||"Company logo")} style={{maxHeight:48,maxWidth:180,objectFit:"contain"}}:null}{!s.logo_url&&String(s.company_name||"Company Name")}</Link><nav className="navlinks">{(pages||[]).map(p=><Link key={p.slug} href={p.slug==="/" ? "/" : `/${p.slug}`}>{p.title}</Link>)}<Link href="/products">Products</Link><Link href="/#projects">Projects</Link><Link href="/contact">Contact</Link></nav></div></header>{children}<footer className="footer"><div className="container"><nav className="footer-links"><Link href="/">Home</Link><Link href="/about">About</Link><Link href="/products">Products</Link><Link href="/#projects">Projects</Link><Link href="/contact">Contact</Link></nav><strong>{s.company_name||"Company Name"}</strong><p>{s.address||"Company address"}</p><p>{s.email||""} {s.phone||""}</p><small>{s.footer_text||""}</small></div></footer>{phone&&<a className="wa" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a>}</>;
}

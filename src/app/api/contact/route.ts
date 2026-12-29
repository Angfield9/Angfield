import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@/lib/supabase/server";
import {contactSchema} from "@/lib/validation";
export const runtime="nodejs";
export async function POST(req:NextRequest){
 const origin=req.headers.get("origin"); if(origin && origin!==new URL(req.url).origin) return NextResponse.json({error:"Invalid request origin."},{status:403});
 const length=Number(req.headers.get("content-length")||0); if(length>12000) return NextResponse.json({error:"Form is too large."},{status:413});
 let form:FormData; try{form=await req.formData();}catch{return NextResponse.json({error:"Invalid form submission."},{status:400});}
 const parsed=contactSchema.safeParse(Object.fromEntries(form.entries())); if(!parsed.success)return NextResponse.json({error:"Please check the form fields and try again."},{status:400});
 const data=parsed.data; if(data.website)return NextResponse.json({ok:true}); const secret=process.env.TURNSTILE_SECRET_KEY; if(!secret)return NextResponse.json({error:"Contact form verification is not configured."},{status:503});
 const verify=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({secret,response:data.turnstileToken}),cache:"no-store"});
 if(!verify.ok)return NextResponse.json({error:"Verification service unavailable."},{status:503}); const verdict=await verify.json(); if(verdict.success!==true || verdict.hostname!==new URL(req.url).hostname)return NextResponse.json({error:"Verification failed."},{status:400});
 const db=await createClient(); const {error}=await db.from("messages").insert({name:data.name,phone:data.phone,email:data.email||null,message:data.message}); if(error)return NextResponse.json({error:"Could not save message."},{status:500});
 return NextResponse.redirect(new URL("/contact?sent=1",req.url),303);
}

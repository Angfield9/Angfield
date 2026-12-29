import {SiteShell} from "@/components/site-shell";
import ContactForm from "./contact-form";
export default function Contact(){return <SiteShell><section className="hero"><div className="container"><h1>Contact</h1><p>Send an enquiry to our team.</p></div></section><section className="section"><div className="container" style={{maxWidth:680}}><ContactForm/></div></section></SiteShell>}

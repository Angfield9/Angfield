import type { Metadata } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";
export const metadata: Metadata = { title:"Corporate Geomatics Website", description:"Surveying, geomatics and geospatial solutions." , manifest:"/manifest.webmanifest", icons:{icon:"/icons/icon-192.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="en"><body>{children}<PwaRegister/></body></html>;
}

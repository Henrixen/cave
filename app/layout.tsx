import type {Metadata,Viewport} from "next";
import {supabaseUrl} from "../lib/config";
import PWA from "./pwa";
import "mapbox-gl/dist/mapbox-gl.css";
import "./globals.css";
export const metadata:Metadata={
 title:"Cave — Min vinkjeller",description:"Din private vinsamling, vinatlas og årgangsguide.",
 manifest:"/manifest.webmanifest",icons:{icon:"/icon-192.png?v=cave-bottle-2",apple:"/apple-touch-icon.png?v=cave-bottle-2"},
 appleWebApp:{capable:true,title:"Cave",statusBarStyle:"default"}
};
export const viewport:Viewport={width:"device-width",initialScale:1,themeColor:"#672f3b"};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="nb"><head><link rel="preconnect" href={supabaseUrl} crossOrigin="anonymous"/></head><body>{children}<PWA/></body></html>}

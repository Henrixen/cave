import type {MetadataRoute} from "next";
export default function manifest():MetadataRoute.Manifest{return {
 name:"Cave — Min vinkjeller",short_name:"Cave",description:"Din private vinsamling og vinatlas.",lang:"nb",start_url:"/",scope:"/",display:"standalone",
 background_color:"#faf9f6",theme_color:"#672f3b",
 icons:[{src:"/icon-192.png?v=cave-bottle-2",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/icon-512.png?v=cave-bottle-2",sizes:"512x512",type:"image/png",purpose:"any"}]
}}

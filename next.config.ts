import type {NextConfig} from "next";
const nextConfig:NextConfig={poweredByHeader:false,outputFileTracingIncludes:{"/api/wine-data":["./data/wine-archives/*.json.gz","./data/wine-archives/manifest.json"]}};
export default nextConfig;

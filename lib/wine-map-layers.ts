import type {Feature,FeatureCollection,Geometry,Polygon,MultiPolygon} from 'geojson';
import type {Wine,Entry} from '../app/data';
import {mapRegionPoint} from './cellar-map';
import {countryID,countryLabels,type CellarCount} from './cellar-statistics';
export type MapFeature=Feature<Geometry,Record<string,any>>;
export type MapCollection=FeatureCollection<Geometry,Record<string,any>>;
export const emptyMap:MapCollection={type:'FeatureCollection',features:[]};
export const mapName=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim();
export function mapBounds(feature:MapFeature):[[number,number],[number,number]]|undefined{
 let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity;
 const visit=(coords:any)=>{if(typeof coords?.[0]==='number'){west=Math.min(west,coords[0]);east=Math.max(east,coords[0]);south=Math.min(south,coords[1]);north=Math.max(north,coords[1])}else if(Array.isArray(coords))coords.forEach(visit)};
 if(feature.geometry.type==='GeometryCollection')feature.geometry.geometries.forEach(g=>{if('coordinates' in g)visit(g.coordinates)});else visit(feature.geometry.coordinates);
 return Number.isFinite(west)?[[west,south],[east,north]]:undefined;
}
const palette=['#943b58','#447f78','#ad792b','#75649e','#b65c49','#548458','#4a779d','#a65f83','#7c813c','#a16438'];
export function areaColour(name:string){let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))>>>0;return palette[h%palette.length]}
export function countryMapData(data:MapCollection,rows:CellarCount[],metric:'bottles'|'wines',country:string):MapCollection{
 const max=Math.max(1,...rows.map(r=>r[metric]));return {...data,features:data.features.map(f=>{const count=rows.find(r=>r.id===f.properties.id)?.[metric]||0;return {...f,properties:{...f.properties,count,selected:f.properties.id===country,opacity:country?0:count?.12+.38*Math.sqrt(count/max):0}}})};
}
export function regionMapData(data:MapCollection,rows:CellarCount[],country:string,selected:string):MapCollection{
 const features=data.features.filter(f=>f.properties.country===country);for(const row of rows){if(row.id.split('|')[0]!==country||features.some(f=>mapName(f.properties.name)===row.id.split('|')[1]))continue;const point=mapRegionPoint(row.name.split(' · ')[0],countryLabels[country]||'',[]);if(point)features.push({type:'Feature',properties:{name:row.name.split(' · ')[0],country,basis:'Omtrentlig atlaspunkt · grense mangler',label:[point[1],point[0]]},geometry:{type:'Point',coordinates:[point[1],point[0]]}})}
 return {...data,features:features.map(f=>{const id=country+'|'+mapName(f.properties.name),row=rows.find(r=>r.id===id);return {...f,properties:{...f.properties,id,count:row?.bottles||0,selected:id===selected,colour:areaColour(f.properties.name)}}})};
}
const appName=(s:string)=>mapName(s).replace(/\b(aoc|aop|docg|doc|igt|ava)\b/g,'').replace(/\s+/g,' ').trim();
const appAliases:Record<string,string>={'moulis-en-medoc':'moulis','sonoma county':'sonoma','saint emilion':'saint-emilion'};
export function appellationMapData(data:MapCollection,wines:Wine[],inventory:Entry[],metric:'bottles'|'wines'):MapCollection{
 const stock=new Map<string,number>();for(const e of inventory){const q=Number(e.qty);if(Number.isFinite(q)&&q>0)stock.set(e.id,(stock.get(e.id)||0)+Math.floor(q))}
 return {...data,features:data.features.map(f=>{const key=appName(f.properties.name);const matching=wines.filter(w=>countryID(w.country)===f.properties.country&&stock.has(w.id)&&(appAliases[appName(w.appellation)]||appName(w.appellation))===key);return {...f,properties:{...f.properties,colour:areaColour(f.properties.name),count:metric==='bottles'?matching.reduce((s,w)=>s+(stock.get(w.id)||0),0):matching.length}}})};
}
export function outlineData(data:MapCollection):MapCollection{return {...data,features:data.features.map(f=>{const {fillGeometry,...properties}=f.properties;return {...f,properties}})}}
export function regionLabels(data:MapCollection):MapCollection{return {...data,features:outlineData(data).features.filter(f=>Array.isArray(f.properties.label)).map(f=>({...f,geometry:{type:'Point',coordinates:f.properties.label}}))}}
// Preserve original outlines separately. Fills are cut into a mosaic by the data
// build, so nested AOCs do not accumulate translucent coats over the base map.
export function fillData(data:MapCollection):MapCollection{return {...data,features:data.features.filter(f=>f.properties.fillGeometry).map(f=>({...f,geometry:f.properties.fillGeometry as Polygon|MultiPolygon,properties:{...f.properties,fillGeometry:undefined}}))}}

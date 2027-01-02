import {wineGeographyIDs,type CellarCount} from './cellar-statistics';
import {mapBounds,type MapCollection,type MapFeature} from './wine-map-layers';
function point(f:MapFeature):number[]|undefined{
 if(Array.isArray(f.properties.label))return f.properties.label;
 if(f.geometry.type==='Point')return f.geometry.coordinates;
 const polygons=f.geometry.type==='MultiPolygon'?f.geometry.coordinates:f.geometry.type==='Polygon'?[f.geometry.coordinates]:[];
 let area=0,best:number[]|undefined;
 for(const poly of polygons){const ring=poly[0];let a=0,x=0,y=0;for(let i=0;i<ring.length-1;i++){const p=ring[i],q=ring[i+1],cross=p[0]*q[1]-q[0]*p[1];a+=cross;x+=(p[0]+q[0])*cross;y+=(p[1]+q[1])*cross}if(Math.abs(a)>area&&a!==0){area=Math.abs(a);best=[x/(3*a),y/(3*a)]}}
 if(best)return best;const b=mapBounds(f);return b?[(b[0][0]+b[1][0])/2,(b[0][1]+b[1][1])/2]:undefined;
}
export function mapCountBubbles(data:MapCollection,rows:CellarCount[],metric:'bottles'|'wines',kind:'country'|'region'|'subregion'):MapCollection{
 return {type:'FeatureCollection',features:rows.flatMap(row=>{const f=data.features.find(f=>kind==='subregion'?wineGeographyIDs({country:f.properties.country,region:f.properties.region,appellation:f.properties.name}).subregion===row.id:f.properties.id===row.id);const centre=f&&point(f),count=row[metric];return centre&&count>0?[{type:'Feature' as const,geometry:{type:'Point' as const,coordinates:centre},properties:{id:row.id,name:kind==='region'?row.name.split(' · ')[0]:row.name,count,kind}}]:[]})};
}
export const cellarMapStyles={regular:'mapbox://styles/mapbox/streets-v12',dark:'mapbox://styles/mapbox/dark-v11',terrain:'mapbox://styles/mapbox/outdoors-v12'} as const;
export type CellarMapStyle=keyof typeof cellarMapStyles;

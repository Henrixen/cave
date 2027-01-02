"use client";
import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {Map as GLMap,GeoJSONSource,MapMouseEvent} from 'mapbox-gl';
import {countryFocus,mapRegionPoint} from '../lib/cellar-map';
import {countryLabels,wineGeographyIDs,type CellarCount} from '../lib/cellar-statistics';
import {emptyMap,mapName,mapBounds,countryMapData,regionMapData,appellationMapData,regionLabels,fillData,outlineData,type MapCollection,type MapFeature} from '../lib/wine-map-layers';
import {Layers3} from 'lucide-react';
import {mapCountBubbles,cellarMapStyles,type CellarMapStyle} from '../lib/map-count-bubbles';
import type {Wine,Entry} from './data';
// Configure the public browser token in Vercel; credentials stay out of source.
const MAPBOX_TOKEN=process.env.NEXT_PUBLIC_MAPBOX_TOKEN?.trim()||'';
const WORLD:[[number,number],[number,number]]=[[-179,-58],[179,79]];
const APPELLATION_COUNTRIES=['FRA','ITA','USA'];
const featureSelection=(f:MapFeature)=>wineGeographyIDs({country:f.properties.country,region:f.properties.region,appellation:f.properties.name});
type Props={toolbarContent?:ReactNode;subregions?:CellarCount[];countries:CellarCount[];regions:CellarCount[];country:string;region:string;subregion?:string;resetToken?:number;onSubregion?:(id:string)=>void;metric:'bottles'|'wines';wines:Wine[];inventory?:Entry[];onCountry:(id:string)=>void;onRegion:(id:string)=>void};
const duration=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:850;
const countryBounds=(id:string)=>countryFocus[id]?.map(([lat,lon])=>[lon,lat]) as [[number,number],[number,number]]|undefined;
export default function CellarWorldMap(props:Props){
 const host=useRef<HTMLDivElement>(null),map=useRef<GLMap|null>(null),latest=useRef(props),lastFocus=useRef(''),dataRef=useRef({countries:emptyMap,regions:emptyMap,apps:emptyMap}),selection=useRef('');latest.current=props;
 const styleChoice=useRef<CellarMapStyle>('regular');
 const [mapStyle,setMapStyle]=useState<CellarMapStyle>('regular'),[styleMenu,setStyleMenu]=useState(false);
 useEffect(()=>{try{const saved=localStorage.getItem('cave-map-style');if(saved&&saved in cellarMapStyles){styleChoice.current=saved as CellarMapStyle;setMapStyle(saved as CellarMapStyle)}}catch{}},[]);
 const [ready,setReady]=useState(false),[countries,setCountries]=useState<MapCollection>(emptyMap),[regions,setRegions]=useState<MapCollection>(emptyMap),[apps,setApps]=useState<MapCollection>(emptyMap),[appellation,setAppellation]=useState(''),[query,setQuery]=useState(''),[showApps,setShowApps]=useState(true),[error,setError]=useState(''),[dataError,setDataError]=useState(''),[loadingAreas,setLoadingAreas]=useState(false),[zoom,setZoom]=useState(1);
 selection.current=appellation;dataRef.current={countries,regions,apps};
 useEffect(()=>{if(!MAPBOX_TOKEN.startsWith('pk.')){setError('Kartet mangler en offentlig Mapbox-nøkkel. Sett NEXT_PUBLIC_MAPBOX_TOKEN i Vercel og bygg appen på nytt.');return}let stopped=false,resize:ResizeObserver|undefined;
 void import('mapbox-gl').then(module=>{if(stopped||!host.current)return;const gl=module.default;const style=()=>cellarMapStyles[styleChoice.current];
 const m=new gl.Map({container:host.current,accessToken:MAPBOX_TOKEN,style:style(),bounds:WORLD,fitBoundsOptions:{padding:16},projection:'mercator',renderWorldCopies:false,minZoom:1,maxZoom:15,cooperativeGestures:true,touchPitch:false});map.current=m;
 m.addControl(new gl.NavigationControl({showCompass:false}),'top-right');m.addControl(new gl.FullscreenControl(),'top-right');m.addControl(new gl.ScaleControl({unit:'metric'}));
 m.on('style.load',()=>{if(stopped)return;
 // National lines remain crisp; density fills disappear in the country view.
 const baseLayers=m.getStyle()?.layers||[];
 const symbol=baseLayers.find(l=>l.type==='symbol')?.id;
 for(const id of ['countries','regions','region-labels','appellations','appellation-fills','appellation-labels','count-bubbles'])m.addSource('cave-'+id,{type:'geojson',data:emptyMap});
 m.addLayer({id:'cave-country-fill',type:'fill',source:'cave-countries',paint:{'fill-color':['get','colour'],'fill-opacity':['get','opacity']}},symbol);
 m.addLayer({id:'cave-country-border',type:'line',source:'cave-countries',paint:{'line-color':['case',['get','selected'],'#354b59','#899da5'],'line-width':['case',['get','selected'],2,0.65],'line-opacity':.85}},symbol);
 m.addLayer({id:'cave-region-fill',type:'fill',source:'cave-regions',paint:{'fill-color':['get','colour'],'fill-opacity':.35}},symbol);
 m.addLayer({id:'cave-region-point',type:'circle',source:'cave-regions',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':6,'circle-color':['get','colour'],'circle-stroke-color':'#fffaf0','circle-stroke-width':2}},symbol);
 m.addLayer({id:'cave-region-border',type:'line',source:'cave-regions',paint:{'line-color':['get','colour'],'line-width':['case',['get','selected'],2.4,1.2],'line-dasharray':[3,1.5]}},symbol);
 m.addLayer({id:'cave-appellation-fill',type:'fill',source:'cave-appellation-fills',minzoom:5.3,paint:{'fill-color':['get','colour'],'fill-opacity':.72}},symbol);
 m.addLayer({id:'cave-appellation-halo',type:'line',source:'cave-appellations',minzoom:5.3,paint:{'line-color':'#fffaf0','line-width':['interpolate',['linear'],['zoom'],5,2,10,4]}},symbol);
 m.addLayer({id:'cave-appellation-border',type:'line',source:'cave-appellations',minzoom:5.3,paint:{'line-color':['get','colour'],'line-width':['interpolate',['linear'],['zoom'],5,.8,10,1.7]}},symbol);
 m.addLayer({id:'cave-appellation-selection',type:'line',source:'cave-appellations',filter:['==',['get','id'],''],paint:{'line-color':'#302529','line-width':3.5}},symbol);
 m.addLayer({id:'cave-region-label',type:'symbol',source:'cave-region-labels',maxzoom:8,filter:['<=',['get','count'],0],layout:{'text-field':['get','caption'],'text-font':['DIN Offc Pro Medium','Arial Unicode MS Regular'],'text-size':13,'text-max-width':12,'text-padding':12},paint:{'text-color':'#493c35','text-halo-color':'#fffaf3','text-halo-width':2}});
 m.addLayer({id:'cave-appellation-label',type:'symbol',source:'cave-appellation-labels',minzoom:6.5,layout:{'text-field':['get','name'],'text-font':['DIN Offc Pro Medium','Arial Unicode MS Regular'],'text-size':['interpolate',['linear'],['zoom'],6.5,11,11,14],'text-padding':9,'text-max-width':11,'symbol-sort-key':['get','area']},paint:{'text-color':'#382f30','text-halo-color':'#fffaf3','text-halo-width':2}});
 m.addLayer({id:'cave-count-bubble',type:'circle',source:'cave-count-bubbles',paint:{'circle-radius':['min',36,['+',12,['*',5,['sqrt',['get','count']]]]],'circle-color':styleChoice.current==='dark'?'#e0c3a0':'#26495b','circle-opacity':.94,'circle-stroke-width':2.5,'circle-stroke-color':styleChoice.current==='dark'?'#162734':'#fffaf0'}});
 m.addLayer({id:'cave-count-label',type:'symbol',source:'cave-count-bubbles',layout:{'text-field':['to-string',['get','count']],'text-size':14,'text-font':['DIN Offc Pro Medium','Arial Unicode MS Regular'],'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':styleChoice.current==='dark'?'#142a3b':'#ffffff'}});
 m.addLayer({id:'cave-count-name',type:'symbol',source:'cave-count-bubbles',layout:{'text-field':['get','name'],'text-size':12,'text-font':['DIN Offc Pro Medium','Arial Unicode MS Regular'],'text-anchor':'bottom','text-offset':[0,-3.6],'text-max-width':12,'text-padding':6},paint:{'text-color':styleChoice.current==='dark'?'#fff8eb':'#203f4c','text-halo-color':styleChoice.current==='dark'?'#142a3b':'#fffaf3','text-halo-width':2}});
 setReady(true);setError('');
 });
 m.on('click',(event:MapMouseEvent)=>{const layers=['cave-count-name','cave-count-label','cave-count-bubble','cave-appellation-label','cave-appellation-fill','cave-region-label','cave-region-point','cave-region-fill','cave-country-fill'].filter(id=>m.getLayer(id));const hits=m.queryRenderedFeatures(event.point,{layers});const bubble=hits.find(f=>f.layer?.id?.startsWith('cave-count-'));if(bubble){const p=bubble.properties;if(p?.kind==='country')latest.current.onCountry(p.id);else if(p?.kind==='region')latest.current.onRegion(p.id);else if(p?.kind==='subregion')latest.current.onSubregion?.(p.id);return}const app=hits.find(f=>f.layer?.id.startsWith('cave-appellation-'));
 if(app){const f=dataRef.current.apps.features.find(f=>f.properties.id===app.properties?.id);if(f){setAppellation(f.properties.id);latest.current.onSubregion?.(featureSelection(f).subregion);const bounds=mapBounds(f);if(bounds)m.fitBounds(bounds,{padding:55,maxZoom:11,duration:duration()})}return}
 const region=hits.find(f=>f.layer?.id.startsWith('cave-region-'));if(region){latest.current.onRegion(region.properties?.id||'');return}
 const country=hits.find(f=>f.layer?.id==='cave-country-fill');if(country)latest.current.onCountry(country.properties?.id||'');
 });
 m.on('mousemove',event=>{const ids=['cave-count-name','cave-count-bubble','cave-appellation-fill','cave-region-fill','cave-country-fill'].filter(id=>m.getLayer(id));m.getCanvas().style.cursor=m.queryRenderedFeatures(event.point,{layers:ids}).length?'pointer':''});
 m.on('zoomend',()=>setZoom(m.getZoom()));m.on('error',event=>{const message=String(event.error?.message||'');if(/401|403|access token|not authorized/i.test(message))setError('Mapbox-tilgangen ble avvist. Kontroller NEXT_PUBLIC_MAPBOX_TOKEN og tillatte nettadresser i Mapbox.');});
 resize=new ResizeObserver(()=>m.resize());resize.observe(host.current);
 }).catch(()=>setError('Kartet kunne ikke åpnes. Nettleseren må støtte WebGL. Statistikken nedenfor er fortsatt tilgjengelig.'));
 return()=>{stopped=true;resize?.disconnect();map.current?.remove();map.current=null};},[]);
 useEffect(()=>{const controller=new AbortController();let alive=true;
 Promise.all([fetch('/maps/countries.geojson',{signal:controller.signal}),fetch('/maps/regions.geojson',{signal:controller.signal})]).then(async responses=>{if(responses.some(r=>!r.ok))throw Error('map-data');const [c,r]=await Promise.all(responses.map(r=>r.json()));if(alive){setCountries(c);setRegions(r)}}).catch(e=>{if(e.name!=='AbortError')setDataError('Lande- eller regiongrensene kunne ikke lastes. Prøv å åpne kartet igjen.');});return()=>{alive=false;controller.abort()};},[]);
 useEffect(()=>{setAppellation('');setQuery('');setApps(emptyMap);const controller=new AbortController();let alive=true;
 if(!APPELLATION_COUNTRIES.includes(props.country)){setLoadingAreas(false);return()=>controller.abort()}
 setLoadingAreas(true);setDataError('');fetch('/maps/appellations-'+props.country+'.geojson',{signal:controller.signal}).then(async r=>{if(!r.ok)throw Error('appellations');return r.json()}).then(d=>{if(alive)setApps(d)}).catch(e=>{if(alive&&e.name!=='AbortError')setDataError('Appellasjonsgrensene kunne ikke lastes. Land og regioner er fortsatt tilgjengelige.');}).finally(()=>{if(alive)setLoadingAreas(false)});return()=>{alive=false;controller.abort()};},[props.country]);
 useEffect(()=>{setAppellation(id=>{const feature=apps.features.find(f=>f.properties.id===id);return feature&&(!props.region||featureSelection(feature).region===props.region)?id:''});setQuery('')},[props.region]);
 useEffect(()=>{if(props.resetToken===undefined)return;setAppellation('');setQuery('');setShowApps(true);lastFocus.current='';map.current?.fitBounds(WORLD,{padding:16,duration:duration()})},[props.resetToken]);
 useEffect(()=>{const m=map.current;if(!ready||!m?.getSource('cave-countries'))return;
 const set=(id:string,data:MapCollection)=>(m.getSource('cave-'+id) as GeoJSONSource).setData(data);
 const regionData=regionMapData(regions,props.regions,props.country,props.region,props.metric);regionData.features.forEach(f=>{const row=props.regions.find(r=>r.id===f.properties.id),count=row?.[props.metric]||0;f.properties.caption=f.properties.name+(count?' · '+count:'')});
 set('countries',countryMapData(countries,props.countries,props.metric,props.country));set('regions',regionData);set('region-labels',regionLabels(regionData));
 const scope=apps.features.filter(f=>(!props.region||featureSelection(f).region===props.region)&&(!props.subregion||featureSelection(f).subregion===props.subregion)),display=appellationMapData({...apps,features:scope},props.wines,props.inventory||[],props.metric);
 const bubbles=props.region?mapCountBubbles(apps,props.subregions||[],props.metric,'subregion'):props.country?mapCountBubbles(regionData,props.regions,props.metric,'region'):mapCountBubbles(countries,props.countries,props.metric,'country');
 set('count-bubbles',bubbles.features.length?bubbles:props.country?mapCountBubbles(regionData,props.regions,props.metric,'region'):bubbles);
 set('appellations',outlineData(display));set('appellation-fills',fillData(display));set('appellation-labels',regionLabels(display));
 const enabled=showApps&&display.features.length>0;
 for(const id of ['cave-appellation-fill','cave-appellation-halo','cave-appellation-border','cave-appellation-label','cave-appellation-selection'])m.setLayoutProperty(id,'visibility',enabled?'visible':'none');
 m.setFilter('cave-appellation-label',['<=',['get','count'],0]);
 m.setPaintProperty('cave-region-fill','fill-opacity',enabled?0:.35);m.setPaintProperty('cave-region-border','line-opacity',enabled?.45:1);m.setFilter('cave-appellation-selection',['==',['get','id'],appellation]);
 const focus=props.country+'|'+props.region+'|'+(props.subregion||'')+'|'+(props.resetToken||0);if(focus!==lastFocus.current&&countries.features.length){lastFocus.current=focus;const r=regionData.features.find(f=>f.properties.id===props.region);let bounds=r?mapBounds(r):props.country?countryBounds(props.country)||mapBounds(countries.features.find(f=>f.properties.id===props.country)||{type:'Feature',properties:{},geometry:{type:'GeometryCollection',geometries:[]}}):WORLD;
 if(!r&&props.region){const row=props.regions.find(r=>r.id===props.region),point=row?mapRegionPoint(row.name.split(' · ')[0],countryLabels[props.country]||'',props.wines):undefined;if(point)bounds=[[point[1]-.3,point[0]-.2],[point[1]+.3,point[0]+.2]]}
 if(props.subregion){const selectedAreas=scope;const combined:MapFeature={type:'Feature',properties:{},geometry:{type:'GeometryCollection',geometries:selectedAreas.map(f=>f.geometry)}};bounds=mapBounds(combined)||bounds}
 if(bounds)m.fitBounds(bounds,{padding:35,maxZoom:props.subregion?11:props.region?9:props.country==='USA'?4.5:6.7,duration:duration()});}
 },[ready,countries,regions,apps,props.country,props.region,props.countries,props.regions,props.wines,props.inventory,props.metric,props.subregion,props.resetToken,props.subregions,showApps,appellation]);
 const currentRegion=regions.features.find(f=>f.properties.country===props.country&&mapName(f.properties.name)===props.region.split('|')[1]);
 const selected=appellationMapData(apps,props.wines,props.inventory||[],props.metric).features.find(f=>f.properties.id===appellation);
 const choices=apps.features.filter(f=>(!props.region||featureSelection(f).region===props.region)&&mapName(f.properties.name).includes(mapName(query))).sort((a,b)=>a.properties.name.localeCompare(b.properties.name,'nb'));
 const choose=(id:string)=>{setAppellation(id);const feature=apps.features.find(f=>f.properties.id===id);props.onSubregion?.(feature?featureSelection(feature).subregion:'');const bounds=feature&&mapBounds(feature);if(bounds)map.current?.fitBounds(bounds,{padding:55,maxZoom:11,duration:duration()})};
 const chooseStyle=(id:CellarMapStyle)=>{setMapStyle(id);setStyleMenu(false);if(styleChoice.current===id)return;styleChoice.current=id;try{localStorage.setItem('cave-map-style',id)}catch{}if(map.current){setReady(false);map.current.setStyle(cellarMapStyles[id])}};
 return <div className="cellar-map-frame" data-swipe-ignore><div className="map-toolbar"><div className="map-extent-buttons"><button type="button" onClick={()=>{props.onCountry('');props.onRegion('');setAppellation('');map.current?.fitBounds(WORLD,{duration:duration()})}}>Hele verden</button><button type="button" onClick={()=>map.current?.fitBounds([[-13,34],[32,61]],{duration:duration()})}>Europa</button></div>{props.toolbarContent}<div className="map-style-control"><button type="button" className="map-style-toggle" aria-expanded={styleMenu} onClick={()=>setStyleMenu(v=>!v)}><Layers3 size={16}/> Kartstil</button>{styleMenu&&<div className="map-style-menu" role="group" aria-label="Kartstil">{([['regular','Vanlig'],['dark','Mørk'],['terrain','Terreng']] as const).map(([id,label])=><button key={id} type="button" aria-pressed={mapStyle===id} onClick={()=>chooseStyle(id)}><i className={'map-style-preview map-style-'+id}/>{label}</button>)}</div>}</div></div>
 <div ref={host} className="interactive-cellar-map" role="region" aria-label="Interaktivt kart over vinkjelleren"/>{!ready&&!error&&<div className="map-loading" role="status">Åpner Mapbox-kartet …</div>}{error&&<p className="map-status-error" role="alert">{error}</p>}
 <div className="wine-map-legend"><span><i className="legend-country"/>Landegrense</span><span><i className="legend-region"/>Region</span><span><i className="legend-appellation"/>Appellasjon</span>{props.country&&apps.features.length>0&&<label><input type="checkbox" checked={showApps} onChange={e=>setShowApps(e.target.checked)}/>Vis appellasjoner</label>}</div>
 {props.country&&<div className="map-appellation-browser">{loadingAreas?<p role="status">Henter appellasjonsområder …</p>:apps.features.length>0?<><label>Søk i appellasjoner<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="For eksempel Pauillac eller Barolo"/></label><label>Velg område<select aria-label="Velg appellasjon" value={appellation} onChange={e=>choose(e.target.value)}><option value="">{choices.length} områder{props.region?' i valgt region':''}</option>{choices.map(f=><option key={f.properties.id} value={f.properties.id}>{f.properties.name} · {f.properties.kind}</option>)}</select></label>{zoom<6.5&&<p>Zoom nærmere for å lese appellasjonsnavnene på kartet.</p>}</>:<p>Dette landet har foreløpig regionoversikt. Appellasjonsgrenser er ikke lagt inn.</p>}</div>}
 {selected&&<div className="map-appellation-card" aria-live="polite"><div><span className="eyebrow">{selected.properties.kind}</span><h3>{selected.properties.name}</h3><p>{selected.properties.region} · {countryLabels[props.country]}</p></div><button type="button" aria-label="Lukk appellasjonsdetaljer" onClick={()=>setAppellation('')}>×</button><p><strong className="bottle-count-circle">{selected.properties.count}</strong> {props.metric==='bottles'?'flasker':'vinprofiler'} med denne appellasjonen registrert</p><small>{selected.properties.basis} · <a href={selected.properties.source} target="_blank" rel="noopener noreferrer">Kilde</a></small></div>}
 {currentRegion&&<p className="map-data-credit">{currentRegion.properties.name}: {currentRegion.properties.basis}</p>}{dataError&&<p className="map-status-error" role="alert">{dataError}</p>}</div>
}

import json,sys
from pathlib import Path
from shapely.geometry import shape,mapping,GeometryCollection
from shapely.ops import unary_union
from shapely import make_valid
from shapely.strtree import STRtree
root=Path(__file__).resolve().parents[1]
import os
os.chdir(root)
def clean(g):
 if g.is_empty:return None
 if g.geom_type not in ['Polygon','MultiPolygon']:
  g=unary_union([x for x in g.geoms if x.geom_type in ['Polygon','MultiPolygon']])
 return None if g.is_empty else json.loads(json.dumps(mapping(g.simplify(.0008,preserve_topology=True)),default=float))
def rounding(x):
 if isinstance(x,(list,tuple)):return [rounding(i) for i in x]
 if isinstance(x,dict):return {k:rounding(v) for k,v in x.items()}
 return round(x,5) if isinstance(x,float) else x
for code in ['FRA','ITA','USA']:
 p=root/'public/maps'/f'appellations-{code}.geojson';d=json.loads(p.read_text());ordered=sorted(d['features'],key=lambda f:(f['properties']['area'],f['properties']['id']));geoms=[shape(f['geometry']).buffer(0) for f in ordered];tree=STRtree(geoms)
 for i,(f,g) in enumerate(zip(ordered,geoms)):
  earlier=[geoms[int(j)] for j in tree.query(g,predicate='intersects') if int(j)<i]
  cut=clean(g.difference(unary_union(earlier))) if earlier else clean(g);f['properties']['fillGeometry']=rounding(cut)
 p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')));print(code,len(d['features']),p.stat().st_size,flush=True)
# Replace French administrative proxies with the union of INAO production areas.
r=json.load(open('app/maps/wine-regions.json'));fr=json.load(open('public/maps/appellations-FRA.geojson'))
for name in sorted(set(f['properties']['region'] for f in fr['features'])):
 shapes=[shape(f['geometry']) for f in fr['features'] if f['properties']['region']==name];g=unary_union(shapes);point=g.representative_point();existing=next((f for f in r['features'] if f['properties']['country']=='FRA' and f['properties']['name']==name),None)
 p={'name':name,'country':'FRA','basis':'INAO · union av geografiske AOC-produksjonsområder','label':[round(point.x,5),round(point.y,5)]}
 f={'type':'Feature','properties':p,'geometry':rounding(clean(g))}
 if existing:existing.update(f)
 else:r['features'].append(f)
for f in r['features']:
 if 'label' not in f['properties']:
  g=shape(f['geometry']);point=(max(g.geoms,key=lambda x:x.area) if g.geom_type=='MultiPolygon' else g).representative_point();f['properties']['label']=[round(point.x,5),round(point.y,5)]
Path('public/maps/regions.geojson').write_text(json.dumps(r,ensure_ascii=False,separators=(',',':')));print('regions',len(r['features']))

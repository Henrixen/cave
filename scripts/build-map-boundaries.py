"""Build small, attributed WGS84 map assets from downloaded publisher data.
Python dependencies: shapely, pyproj, pyshp. Input directory: .map-sources.
See app/maps/README.md for exact source URLs, dates and licences.
"""
from pathlib import Path
import json, zipfile, unicodedata, collections
import shapefile
from shapely.geometry import shape, mapping, box, Polygon, MultiPolygon
from shapely.ops import transform, unary_union
from shapely import make_valid
from pyproj import Transformer, CRS
ROOT=Path(__file__).resolve().parents[1]; SRC=ROOT/'.map-sources'; OUT=ROOT/'public/maps'
OUT.mkdir(parents=True,exist_ok=True)
def normal(s):return ''.join(c for c in unicodedata.normalize('NFD',s) if unicodedata.category(c)!='Mn').lower().strip()
def polygon(g):
 g=make_valid(g)
 if g.geom_type in ('Polygon','MultiPolygon'):return g
 return unary_union([p for p in g.geoms if p.geom_type in ('Polygon','MultiPolygon')])
def rounded(x):
 if isinstance(x,(list,tuple)):return [rounded(v) for v in x]
 if isinstance(x,float):return round(x,5)
 return x
def geom(g,t=.0008):return {k:rounded(v) for k,v in mapping(polygon(g).simplify(t,preserve_topology=True)).items()}
def write(name,features):
 (OUT/name).write_text(json.dumps({'type':'FeatureCollection','features':features},ensure_ascii=False,separators=(',',':')))
 print(name,len(features),(OUT/name).stat().st_size,flush=True)
def feature(g,p):
 components=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]; point=max(components,key=lambda x:x.area).representative_point()
 return {'type':'Feature','properties':{**p,'area':round(g.area,8),'label':[round(point.x,5),round(point.y,5)]},'geometry':geom(g)}
# Preserve country geometry rather than reconstructing coastlines from SVG paths.
world=[]
for f in json.loads((SRC/'world.json').read_text())['features']:
 p=f['properties'];i=p['ADM0_A3'];g=shape(f['geometry'])
 if i=='FRA':g=g.intersection(box(-6,41,11,52))
 if g.is_empty:continue
 g=shape(geom(g,.003))
 if g.geom_type=='MultiPolygon':
  largest=max(g.geoms,key=lambda x:x.area);g=MultiPolygon([x for x in g.geoms if x.area>=.001 or x==largest])
 country_geom=geom(g,.008)
 def four(x):
  if isinstance(x,list):return [four(v) for v in x]
  return round(x,4) if isinstance(x,float) else x
 country_geom['coordinates']=four(country_geom['coordinates'])
 world.append({'type':'Feature','properties':{'id':i,'name':p['NAME']},'geometry':country_geom})
write('countries.geojson',world)
regions=json.loads((ROOT/'app/maps/wine-regions.json').read_text())['features']
fr_regions=[(f['properties']['name'],shape(f['geometry'])) for f in regions if f['properties']['country']=='FRA']
# Geographic AOC production areas, NOT vineyard-parcel cadastre. Group denominations
# under their published appellation to avoid falsely drawing individual crus.
with zipfile.ZipFile(SRC/'inao.zip') as z:z.extractall(SRC/'inao')
p=next((SRC/'inao').glob('*.shp'));r=shapefile.Reader(str(p));project=Transformer.from_crs(CRS.from_wkt(p.with_suffix('.prj').read_text()),4326,always_xy=True).transform
groups=collections.defaultdict(list)
for sr in r.iterShapeRecords():
 d=sr.record.as_dict()
 if 'Vin' not in d['categorie'] or d['signe']!='AOC':continue
 groups[d['app']].append(transform(project,shape(sr.shape.__geo_interface__)))
fr=[]
for name,items in groups.items():
 g=polygon(unary_union(items));point=g.representative_point();overlaps=[(g.intersection(r).area,n) for n,r in fr_regions if g.intersects(r)];parent=max(overlaps,default=(0,''))[1]
 # These are editorial grouping labels only. Geometry always remains publisher data.
 if not parent:
  x,y=point.x,point.y
  parent='Loire' if y>46 and x<4 else 'Rhône' if 3.4<x<5.4 and y>43.5 else 'Provence' if x>4.3 and y<44.5 else 'Sud-Ouest'
 fr.append(feature(g,{'id':'FRA|'+normal(name),'name':name,'country':'FRA','region':parent,'kind':'AOC','basis':'INAO · geografisk produksjonsområde','source':'https://www.data.gouv.fr/datasets/delimitation-des-aires-geographiques-des-siqo','date':'2026-11-30','licence':'Licence Ouverte 2.0'}))
write('appellations-FRA.geojson',sorted(fr,key=lambda f:-f['properties']['area']))
with zipfile.ZipFile(SRC/'piemonte.zip') as z:z.extractall(SRC/'piemonte')
p=next((SRC/'piemonte').glob('*.shp'));r=shapefile.Reader(str(p));project=Transformer.from_crs(CRS.from_wkt(p.with_suffix('.prj').read_text()),4326,always_xy=True).transform
it=[]
for sr in r.iterShapeRecords():
 d=sr.record.as_dict();g=polygon(transform(project,shape(sr.shape.__geo_interface__)));name=d['denominazi']
 it.append(feature(g,{'id':'ITA|'+normal(name),'name':name,'country':'ITA','region':'Piemonte','kind':d['tipo'],'basis':'Regione Piemonte · produksjonsområde','source':'https://www.geoportale.piemonte.it/','date':'2025-10-14','licence':'CC BY 4.0'}))
write('appellations-ITA.geojson',sorted(it,key=lambda f:-f['properties']['area']))
# UC Davis digitised AVAs: published current-boundary collection, never history.
if (SRC/'ava.json').exists():
 us=[]
 for f in json.loads((SRC/'ava.json').read_text())['features']:
  p=f['properties']
  if p.get('valid_end') or p.get('removed'):continue
  state=p.get('state') or '';county=p.get('county') or '';name=p['name'];g=polygon(shape(f['geometry']))
  parent='Sonoma' if 'Sonoma' in county and 'Napa' not in county else 'Napa' if 'Napa' in county and 'Sonoma' not in county else 'California' if 'CA' in state else 'Oregon' if 'OR' in state else 'Washington' if 'WA' in state else state
  us.append(feature(g,{'id':'USA|'+normal(name),'name':name,'country':'USA','region':parent,'kind':'AVA','basis':'UC Davis · digitalisert AVA','source':'https://ucdavislibrary.github.io/ava/data.html','date':'2026-12-29','licence':'CC0'}))
 write('appellations-USA.geojson',sorted(us,key=lambda f:-f['properties']['area']))

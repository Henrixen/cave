"""Build server-side search archives from the original X-Wines and Kaggle CSVs.
Usage: python scripts/build-wine-archives.py /path/XWines_Full_100K_wines.csv /path/winemag-data-130k-v2.csv
Only factual catalog fields are imported; review prose, historical prices, user IDs and ratings logs are omitted.
"""
import ast,csv,gzip,json,re,sys,hashlib
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'data/wine-archives'
out.mkdir(parents=True,exist_ok=True)
def items(raw):
 try:return ast.literal_eval(raw)
 except (ValueError,SyntaxError):return []
def save(name,rows):
 raw=json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()
 with (out/(name+'.json.gz')).open('wb') as f:
  with gzip.GzipFile(filename='',mode='wb',fileobj=f,mtime=0) as z:z.write(raw)
 print(name,len(rows),'records;',len(raw),'bytes uncompressed')
 return len(rows)
counts={}
with open(sys.argv[1],encoding='utf-8-sig',newline='') as f:
 rows=[]
 for r in csv.DictReader(f):
  years=[v for v in items(r['Vintages']) if isinstance(v,int) and 1900<=v<=2022]
  rows.append({'id':r['WineID'],'name':r['WineName'],'producer':r['WineryName'],'type':r['Type'],'country':r['Country'],'region':r['RegionName'],'grapes':items(r['Grapes']),'food':items(r['Harmonize']),'abv':float(r['ABV']) if r['ABV'] else None,'body':r['Body'],'acidity':r['Acidity'],'style':r['Elaborate'],'vintages':sorted(set(years),reverse=True)})
 counts['xwines']=save('xwines',rows)
with open(sys.argv[2],encoding='utf-8-sig',newline='') as f:
 rows=[];seen=set()
 for r in csv.DictReader(f):
  identity=tuple(r.get(k,'') for k in ['title','winery','points','variety','country','province','region_1'])
  if identity in seen:continue
  seen.add(identity)
  rows.append({'id':r['id'],'name':r['title'],'producer':r['winery'],'country':r['country'],'region':r['province'],'appellation':r['region_1'],'variety':r['variety'],'points':int(r['points']) if r['points'] else None})
 counts['winetasting']=save('winetasting',rows)
manifest={'counts':counts,'originalRows':{'xwines':100646,'winetasting':129971},'archiveYears':{'xwines':2022,'winetasting':2021},'sha256':{Path(p).name:hashlib.sha256(Path(p).read_bytes()).hexdigest() for p in sys.argv[1:3]}}
(out/'manifest.json').write_text(json.dumps(manifest,indent=2))

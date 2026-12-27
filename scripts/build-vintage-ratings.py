"""Extract factual ratings by PDF cell coordinates. Requires PyMuPDF.
Usage: python scripts/build-vintage-ratings.py france.pdf other-countries.pdf
Run from the repository root. No estimate is inserted for empty/malformed cells.
"""
from pathlib import Path
import fitz,re,json,sys
out=[]
fr=[('Bordeaux','Vestbredden · Rød'),('Bordeaux','Østbredden · Rød'),('Bordeaux','Tørr hvit'),('Bordeaux','Sauternes · Søt hvit'),('Bourgogne',"Côte d’Or · Rød"),('Bourgogne',"Côte d’Or · Hvit"),('Rhône','Nord · Rød'),('Rhône','Sør · Rød'),('Loire','Hvit'),('Loire','Rød'),('Languedoc-Roussillon','Rød'),('Champagne','Musserende'),('Alsace','Hvit')]
world=[('Italia','Piemonte','Rød'),('Italia','Toscana','Rød'),('Italia','Veneto','Rød'),('Spania','Rioja','Rød'),('Spania','Catalonia','Penedès / Catalonia · Rød'),('Spania','Ribera del Duero','Rød'),('Portugal','Douro','Portvin · Forsterket'),('Tyskland','Mosel','Hvit'),('Tyskland','Rhinen','Hvit'),('Tyskland','Franken','Hvit'),('Østerrike','Østerrike','Hvit'),('Australia','South Australia','Rød'),('Australia','Barossa','Rød'),('Australia','Coonawarra','Rød'),('USA','California','Rød'),('USA','California','Hvit'),('England','Sør-England','Musserende')]
for file,cols,source in [('vmp-france',[('Frankrike',a,b) for a,b in fr],'https://cdn.sanity.io/files/iv1p66d7/production/cde5e8882a982dc46283476e714d2f35283e8caa.pdf'),('vmp-world',world,'https://cdn.sanity.io/files/iv1p66d7/production/f09d1104c5d49c8403a4a42ba78c8ff86654a163.pdf')]:
 doc=fitz.open(sys.argv[1] if file=='vmp-france' else sys.argv[2]);words=doc[0].get_text('words');anchor=next(w for w in words if w[4]=='2025');first=[w for w in words if abs(w[1]-anchor[1])<1 and w[0]>anchor[2]];first.sort(key=lambda w:w[0]);assert len(first)==len(cols)
 centers=[(w[0]+w[2])/2 for w in first];maps=[{} for c in cols]
 for page in doc:
  words=page.get_text('words');anchors=[w for w in words if re.fullmatch(r'(?:19|20)\d{2}',w[4]) and w[0]<90]
  for year in anchors:
   line=[w for w in words if abs(w[1]-year[1])<1 and w[0]>year[2]]
   for word in line:
    i=min(range(len(cols)),key=lambda i:abs((word[0]+word[2])/2-centers[i]));text=word[4]
    assert abs((word[0]+word[2])/2-centers[i])<17,(text,i)
    # A single malformed "6-" is kept as unscored, not guessed.
    if not re.fullmatch(r'(?:10|[1-9])(?:-(?:10|[1-9]))?',text):
     assert text=='6-',text
    assert int(year[4]) not in maps[i];maps[i][int(year[4])]=text
 for (country,region,label),mapping in zip(cols,maps):
  out.append({'country':country,'region':region,'label':label,'source':source,'values':[[y,mapping.get(y)] for y in range(2025,1954,-1)]})
Path('app/vintage-ratings.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')))
print('30 styles,',sum(sum(v is not None for y,v in c['values']) for c in out),'printed ratings; blanks preserved')

export type GrapeShare={name:string;percent:number};
const key=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function grapeShares(rows:unknown):GrapeShare[]{
 if(!Array.isArray(rows))return [];
 const shares:GrapeShare[]=[];
 for(const raw of rows){
  if(!raw||typeof raw!=="object")continue;
  const g=raw as Record<string,unknown>,name=g.grapeDesc??g.name??g.grape;
  const value=g.grapePct??g.percentage??g.percent??g.grapePercentage;
  if(typeof name!=="string"||!name.trim()||value===null||value===undefined||String(value).trim()==="")continue;
  const percent=Number(String(value).replace("%","").replace(",",".").trim());
  if(!Number.isFinite(percent)||percent<=0||percent>100||shares.some(s=>key(s.name)===key(name)))continue;
  shares.push({name:name.trim(),percent});
 }
 return shares.reduce((sum,s)=>sum+s.percent,0)>100.1?[]:shares;
}
export function grapeLabel(name:string,shares?:GrapeShare[]){const s=shares?.find(s=>key(s.name)===key(name));return s?name+" · "+s.percent.toLocaleString("nb-NO")+" %":name}
export function explicitDrinkWindow(from:unknown,to:unknown){const a=Number(from),b=Number(to);return Number.isInteger(a)&&Number.isInteger(b)&&a>=1900&&b>=a&&b<=2200?{drinkFrom:a,drinkTo:b}:{}}

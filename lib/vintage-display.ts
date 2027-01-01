// Presentation conversion only. Stored source scores and ranking remain 1–10.
export function vintagePoints(display:string,scale:10|100=100){
 if(scale===10)return display;
 if(!/^(?:10|[1-9])(?:[–-](?:10|[1-9]))?$/.test(display))return display;
 return display.split(/[–-]/).map(n=>String(Number(n)*10)).join('–');
}

// Compact EAN-13 / EAN-8 reader used when native BarcodeDetector is missing.
// Each scanline is converted into runs, decoded and checksum-validated.
const L=["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
const G=["0100111","0110011","0011011","0100001","0011101","0111001","0000101","0010001","0001001","0010111"];
const R=L.map(s=>s.replace(/./g,c=>c==="1"?"0":"1"));
const PAR=["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
export function validEAN(code:string){if(!/^\d{8}$|^\d{13}$/.test(code))return false;let sum=0;for(let i=code.length-2,j=0;i>=0;i--,j++)sum+=Number(code[i])*(j%2===0?3:1);return (10-sum%10)%10===Number(code.at(-1))}
function digit(runs:number[],tables:string[][],start:number,unit:number,startBit:string){const weights=runs.slice(start,start+4);const sum=weights.reduce((a,b)=>a+b,0);let best={score:Infinity,d:-1,p:-1};if(sum<unit*4.7||sum>unit*9.3)return best;
 for(let p=0;p<tables.length;p++)for(let d=0;d<10;d++){const pat=tables[p][d];if(pat[0]!==startBit)continue;const widths=pat.match(/(0+|1+)/g)!.map(s=>s.length);let score=0;for(let i=0;i<4;i++)score+=Math.abs(weights[i]/(sum/7)-widths[i]);if(score<best.score)best={score,d,p}}
 return best.score<1.9?best:{score:Infinity,d:-1,p:-1};
}
export function decodeLine(input:number[]):string|null{
 for (const bits of [input,[...input].reverse()]) {
 const runs:number[]=[],colors:number[]=[];for(let b of bits){if(colors.at(-1)===b)runs[runs.length-1]++;else{colors.push(b);runs.push(1)}}
 for(let i=0;i<runs.length-43;i++){if(colors[i]!==1)continue;let start=runs.slice(i,i+3);let u=start.reduce((a,b)=>a+b,0)/3;if(u<1||start.some(v=>v/u<.5||v/u>1.7))continue;
 for(let n of [6,4]){const middle=i+3+4*n,end=middle+5+4*n;if(end+3>runs.length)continue;
 const guards=[...runs.slice(middle,middle+5),...runs.slice(end,end+3)];if(guards.some(v=>v/u<.45||v/u>1.8))continue;
 if(colors[middle]!==0||colors[end]!==1)continue;
 let left="",right="",par="",failed=false;
 for(let j=0;j<n;j++){let d=digit(runs,n===6?[L,G]:[L],i+3+4*j,u,"0");if(d.d<0){failed=true;break}left+=d.d;par+=d.p===0?"L":"G"}
 if(failed)continue;
 for(let j=0;j<n;j++){let d=digit(runs,[R],middle+5+4*j,u,"1");if(d.d<0){failed=true;break}right+=d.d}
 if(failed)continue;
 let prefix=n===6?PAR.indexOf(par):0;if(prefix<0)continue;
 let code=(n===6?String(prefix):"")+left+right;if(validEAN(code))return code;
 }
 }
 }
 return null
}
export function readEAN(video:HTMLVideoElement|HTMLImageElement,canvas:HTMLCanvasElement):string|null{
 const vw="videoWidth" in video?video.videoWidth:video.naturalWidth,vh="videoHeight" in video?video.videoHeight:video.naturalHeight;
 if(vw<100||vh<50)return null;
 let scale=Math.min(1,1600/vw);canvas.width=Math.round(vw*scale);canvas.height=Math.round(vh*scale);const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)return null;ctx.drawImage(video,0,0,canvas.width,canvas.height);const w=canvas.width,h=canvas.height;
 for(const f of [.5,.43,.57,.35,.65,.28,.72]){
 const {data}=ctx.getImageData(0,Math.round(h*f),w,1);let grey:number[]=[];let lo=255,hi=0;for(let i=0;i<data.length;i+=4){const g=(data[i]*.299+data[i+1]*.587+data[i+2]*.114);grey.push(g);lo=Math.min(lo,g);hi=Math.max(hi,g)}
 if(hi-lo<55)continue;
 for(let t of [.5,.38,.62]){const code=decodeLine(grey.map(g=>g<lo+(hi-lo)*t?1:0));if(code)return code}
 }
 return null
}

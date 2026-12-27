// Remove only near-white pixels connected to the outer edge, never isolated label whites.
export function removeWhiteBorder(pixels:Uint8ClampedArray,width:number,height:number){
 if(width<2||height<2||pixels.length!==width*height*4)return false;
 const white=(n:number)=>{const i=n*4;return pixels[i+3]===0||Math.min(pixels[i],pixels[i+1],pixels[i+2])>=236&&Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2])<=16};
 let edges=0,light=0;for(let x=0;x<width;x++){edges+=2;light+=Number(white(x))+Number(white((height-1)*width+x))}for(let y=1;y<height-1;y++){edges+=2;light+=Number(white(y*width))+Number(white(y*width+width-1))}if(light/edges<.65)return false;
 const seen=new Uint8Array(width*height),queue=new Int32Array(width*height);let head=0,tail=0;
 const add=(n:number)=>{if(!seen[n]&&white(n)){seen[n]=1;queue[tail++]=n}};
 for(let x=0;x<width;x++){add(x);add((height-1)*width+x)}for(let y=1;y<height-1;y++){add(y*width);add(y*width+width-1)}
 while(head<tail){const n=queue[head++],x=n%width;if(x)add(n-1);if(x<width-1)add(n+1);if(n>=width)add(n-width);if(n<width*(height-1))add(n+width)}
 for(let n=0;n<tail;n++){const i=queue[n]*4,min=Math.min(pixels[i],pixels[i+1],pixels[i+2]);pixels[i+3]=Math.min(pixels[i+3],Math.max(0,Math.min(255,(250-min)*18)))}
 return true;
}

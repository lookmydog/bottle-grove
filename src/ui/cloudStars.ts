import { starlightThroughCloud } from '@/engine/cloudNest';

type Star={x:number;y:number;r:number;shine:number;hue:'warm'|'blue'|'lilac';river?:boolean};
const stellarColors={warm:'255,240,198',blue:'187,223,254',lilac:'224,200,247'} as const;
const sky:Star[]=[
  {x:30,y:63,r:.8,shine:.57,hue:'blue'}, {x:49,y:44,r:1.22,shine:.88,hue:'warm'},
  {x:74,y:55,r:.7,shine:.56,hue:'lilac'}, {x:95,y:37,r:.8,shine:.63,hue:'blue'},
  {x:115,y:65,r:1.1,shine:.76,hue:'warm'}, {x:148,y:48,r:.65,shine:.61,hue:'blue'},
  {x:170,y:33,r:1.05,shine:.76,hue:'lilac'}, {x:195,y:53,r:.75,shine:.64,hue:'warm'},
  {x:233,y:39,r:.7,shine:.67,hue:'blue'}, {x:263,y:59,r:1.05,shine:.82,hue:'lilac'},
  {x:287,y:45,r:.7,shine:.59,hue:'blue'}, {x:310,y:55,r:.7,shine:.62,hue:'warm'},
  {x:344,y:35,r:1.2,shine:.78,hue:'warm'}, {x:361,y:49,r:.65,shine:.61,hue:'blue'},
  {x:376,y:69,r:.85,shine:.72,hue:'lilac'}, {x:355,y:104,r:.65,shine:.55,hue:'warm'},
  {x:71,y:134,r:.75,shine:.71,hue:'warm'}, {x:119,y:153,r:.64,shine:.57,hue:'blue'},
  {x:160,y:140,r:.74,shine:.56,hue:'blue'}, {x:316,y:138,r:.74,shine:.61,hue:'lilac'},
];
const riverY=(x:number)=>125-27*Math.sin((x-53)*Math.PI/316)+12*Math.sin((x-159)*Math.PI/185)-.105*(x-135);
const closeToMoon=(x:number,y:number)=>Math.hypot(x-228,y-87)<24;
const rnd=(i:number)=>{const n=Math.sin(i*19.273+9.1)*43371.19;return n-Math.floor(n);};

// Fixed positions avoid flickering or shifting with repaint, drag, reload, or photo export.
const river:Star[]=[];
for(let i=0;i<36;i++){
  const x=55+i*8.55+(rnd(i+21)-.5)*5;
  const y=riverY(x)+(rnd(i+61)-.5)*19;
  if(closeToMoon(x,y))continue;
  river.push({x,y,r:.52+rnd(i+77)*.68,shine:.48+rnd(i+109)*.43,
    hue:i%5===0?'warm':i%3===0?'lilac':'blue',river:true});
}
for(const [x,y] of [[125,111],[155,103],[179,109],[202,112],[250,105],[274,98],[313,82],[337,76]]){
  if(!closeToMoon(x,y))river.push({x,y,r:1.65,shine:1,hue:x%3===0?'blue':'warm',river:true});
}
const flecks=Array.from({length:83},(_,i)=>{
  const x=52+rnd(i+329)*306,y=riverY(x)+(rnd(i+729)-.5)*28;
  return {x,y,r:.28+rnd(i+449)*.5,shine:.08+rnd(i+933)*.19};
}).filter(({x,y})=>!closeToMoon(x,y));

export function drawCloudStars(ctx:CanvasRenderingContext2D,opacity:(x:number,y:number)=>number):number{
  let revealed=0;
  ctx.save();
  for(const {x,y,r,shine} of flecks){
    const a=starlightThroughCloud(opacity(x,y))*shine;
    if(a<.03)continue;
    ctx.fillStyle=`rgba(194,202,247,${a})`;
    ctx.fillRect(x-r*.5,y-r*.5,r,r);
  }
  for(const star of [...sky,...river]){
    const {x,y,r,shine,hue}=star;
    const a=starlightThroughCloud(opacity(x,y))*shine;
    if(a<.028)continue;
    if(star.river&&a>.41)revealed++;
    const color=stellarColors[hue];
    if(r>1){
      const g=ctx.createRadialGradient(x,y,0,x,y,r*3.8);
      g.addColorStop(0,`rgba(${color},${a*.42})`);g.addColorStop(1,`rgba(${color},0)`);
      ctx.fillStyle=g;ctx.fillRect(x-r*3.8,y-r*3.8,r*7.6,r*7.6);
    }
    ctx.fillStyle=`rgba(${color},${a})`;
    ctx.beginPath();ctx.arc(x,y,r*.78,0,Math.PI*2);ctx.fill();
    if(r>1.4){
      ctx.strokeStyle=`rgba(${color},${a*.51})`;ctx.lineWidth=.58;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(x-r*1.85,y);ctx.lineTo(x+r*1.85,y);
      ctx.moveTo(x,y-r*2.35);ctx.lineTo(x,y+r*2.35);ctx.stroke();
      ctx.fillStyle=`rgba(255,253,235,${a})`;ctx.beginPath();ctx.arc(x,y,.69,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
  return revealed;
}

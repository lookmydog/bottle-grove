import {courierClear,puddleMoonlight} from '@/engine/cloudCourier';
import {PUDDLE} from '@/engine/cloudPuddle';
import { drawCloudStars } from './cloudStars';
import { CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,CLOUD_SHAPES,CLOUD_BRUSH_RADIUS,lightAtMoonBanks,moonRayIntensity,sampleMoonBeams,
  type CloudPainting, type CloudPoint, type CloudShower, type MoonBanks } from '@/engine/cloudNest';

function layer():CanvasRenderingContext2D{
  const canvas=document.createElement('canvas');
  canvas.width=W;canvas.height=H;
  return canvas.getContext('2d',{willReadFrequently:true})!;
}

const lobes=[
  [-.68,.03,.41,.49],[-.5,-.09,.42,.53],[-.24,-.27,.37,.69],[.07,-.2,.48,.62],
  [.36,-.04,.47,.61],[.66,.12,.37,.44],[.17,.25,.69,.51],[-.39,.29,.51,.42],
  [-.7,.27,.26,.23],[.50,.25,.39,.33],[-.04,-.42,.25,.43],[.27,-.16,.29,.53],
] as const;

export class CloudPainter {
  private fog=layer();
  private patch=layer();
  private glow=layer();
  private lightPixels=this.glow.createImageData(W,H);
  private stamps=CLOUD_SHAPES.map((shape,i)=>{
    const ctx=layer();
    ctx.translate(W/2,H/2);
    const palette=[
      ['239,222,207','168,158,178','100,112,147'],
      ['228,220,212','158,163,182','94,112,147'],
      ['216,225,220','141,163,180','77,102,142'],
    ][i];
    for(const [x,y,sx,sy] of lobes){
      ctx.save();ctx.translate(x*shape.rx,y*shape.ry);ctx.scale(sx*shape.rx,sy*shape.ry);
      const g=ctx.createRadialGradient(-.13,-.24,0,0,0,1);
      g.addColorStop(0,`rgba(${palette[0]},.76)`);g.addColorStop(.44,`rgba(${palette[1]},.74)`);
      g.addColorStop(.73,`rgba(${palette[2]},.37)`);g.addColorStop(1,`rgba(${palette[2]},0)`);
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    // Fine stationary pigment variation inside the cloud, not a moving pattern.
    ctx.globalCompositeOperation='source-atop';
    let seed=520+i;
    const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
    for(let n=0;n<2200;n++){
      ctx.fillStyle=n%2?'#fff5e41c':'#343c5715';
      ctx.fillRect((rand()-.5)*shape.rx*2.25,(rand()-.5)*shape.ry*2.25,.8+rand()*1.9,.6+rand());
    }
    return ctx.canvas;
  });

  constructor(private readonly canvas:HTMLCanvasElement){canvas.width=W*2;canvas.height=H*2;}

  draw(painting:CloudPainting,brush?:CloudPoint,shower?:CloudShower,wasClear=false){
    const fog=this.fog,patch=this.patch;
    fog.clearRect(0,0,W,H);
    painting.forEach((c,i)=>{
      patch.clearRect(0,0,W,H);
      patch.drawImage(this.stamps[i],c.x-W*c.stretch/2,c.y-H/2,W*c.stretch,H);
      patch.globalCompositeOperation='destination-out';
      for(const cut of c.cuts){
        const x=c.x+cut.x*c.stretch,y=c.y+cut.y,r=CLOUD_BRUSH_RADIUS;
        const g=patch.createRadialGradient(x,y,r*.56,x,y,r);
        g.addColorStop(0,'#000');g.addColorStop(1,'#0000');
        patch.fillStyle=g;patch.fillRect(x-r,y-r,r*2,r*2);
      }
      patch.globalCompositeOperation='source-over';
      fog.drawImage(patch.canvas,0,0);
    });
    if(shower){
      const {x,y,width,strength}=shower;
      const radius=Math.max(30,width*.72),cy=y-12;
      const tint=fog.createRadialGradient(x,cy,3,x,cy,radius);
      tint.addColorStop(0,`rgba(32,42,73,${.48+strength*.2})`);
      tint.addColorStop(.66,`rgba(40,51,84,${.27+strength*.16})`);
      tint.addColorStop(1,'#202a4900');
      fog.globalCompositeOperation='source-atop';
      fog.fillStyle=tint;fog.fillRect(x-radius,cy-radius,radius*2,radius*2);
      fog.globalCompositeOperation='source-over';
    }
    const ctx=this.canvas.getContext('2d')!;
    ctx.setTransform(2,0,0,2,0,0);
    ctx.clearRect(0,0,W,H);
    const top=20;
    const mask=fog.getImageData(0,top,W,211).data;
    const alpha=(x:number,y:number)=>mask[((Math.round(y)-top)*W+Math.round(x))*4+3]/255;
    const visible=drawCloudStars(ctx,alpha);
    this.canvas.dataset.starsRevealed=String(visible);
    const beams=sampleMoonBeams(alpha);
    const light=this.light(ctx,beams);
    ctx.drawImage(fog.canvas,0,0);
    if(brush){
      ctx.beginPath();ctx.arc(brush.x,brush.y,CLOUD_BRUSH_RADIUS*.8,0,Math.PI*2);
      ctx.strokeStyle='#fff2cebb';ctx.setLineDash([2.5,4]);ctx.lineWidth=1.4;ctx.stroke();
      ctx.setLineDash([]);
    }
    return {light,clear:courierClear(alpha,wasClear),puddleLight:puddleMoonlight(beams,PUDDLE.x)};
  }

  private light(ctx:CanvasRenderingContext2D,openings:ReturnType<typeof sampleMoonBeams>):MoonBanks {
    // Shade continuously between sampled rays instead of painting separate strips.
    const data=this.lightPixels.data;
    data.fill(0);
    const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
    for(let y=88;y<265;y++){
      const f=Math.max(.08,(y-87)/146);
      const rise=smooth((y-87)/44);
      for(let x=0;x<W;x++){
        const destination=228+(x-228)/f;
        const i=(destination-32)/10;
        if(i<0||i>=openings.length-1)continue;
        const j=Math.floor(i),t=i-j;
        const beam=openings[j].shade*(1-t)+openings[j+1].shade*t;
        const floor=destination<146?245:destination>273?226:224;
        const taper=smooth((floor+19-y)/74);
        const edge=smooth(i/7.5)*smooth((openings.length-1-i)/7.5);
        const intensity=moonRayIntensity(beam)*rise*taper*edge;
        const offset=(y*W+x)*4;
        data[offset]=244;data[offset+1]=219;data[offset+2]=167;
        data[offset+3]=Math.round(intensity*56);
      }
    }
    this.glow.putImageData(this.lightPixels,0,0);
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.drawImage(this.glow.canvas,0,0);
    for(const {x,shade} of openings){
      const a=moonRayIntensity(shade);
      const y=x<148?246:x>268?225:234;
      if(x<145||x>275){
        ctx.save();ctx.translate(x,y);ctx.scale(1,.36);
        const spot=ctx.createRadialGradient(0,0,0,0,0,19);
        spot.addColorStop(0,`rgba(255,221,139,${a*.21})`);spot.addColorStop(1,'#ffe8b100');
        ctx.fillStyle=spot;ctx.fillRect(-19,-19,38,38);ctx.restore();
      }
    }
    ctx.restore();
    return lightAtMoonBanks(openings);
  }
}

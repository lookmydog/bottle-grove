import {CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,cloudClamp,type CloudPoint,type CloudShower} from '@/engine/cloudNest';
import {PUDDLE,VISIBLE_WATER,puddleContains,puddleWater,rainsIntoPuddle} from '@/engine/cloudPuddle';

const localFrog={x:22,y:255};
const hopTime=740;

export class CloudPuddleArt {
  private readonly ctx:CanvasRenderingContext2D;
  private readonly sprite=new Image();
  private frame?:number;
  private last?:number;
  private water=0;
  private wet=false;
  private progress=0;
  private ripple=1800;
  private point=PUDDLE;
  private visible=false;
  private reduced=false;
  private shaded=true;

  constructor(private readonly layer:HTMLCanvasElement,private readonly hint:HTMLElement){
    layer.width=W*2;layer.height=H*2;
    this.ctx=layer.getContext('2d')!;
    this.ctx.setTransform(2,0,0,2,0,0);
    this.ctx.imageSmoothingQuality='high';
    this.sprite.addEventListener('load',()=>{if(this.visible)this.draw();});
  }

  reset():void{
    this.stop();
    this.water=0;this.wet=false;this.progress=0;this.ripple=1800;
  }

  stop():void{
    this.visible=false;
    if(this.frame!==undefined)cancelAnimationFrame(this.frame);
    this.frame=undefined;this.last=undefined;
  }

  /** A real local shower, not the rain status from the opposite bank. */
  update(shower:CloudShower|undefined,visible:boolean,reduced:boolean,shaded:boolean):void{
    if(!visible){this.stop();return;}
    this.visible=true;this.reduced=reduced;this.shaded=shaded;
    const wet=rainsIntoPuddle(shower);
    if(wet&&!this.wet)this.ripple=1800;
    this.wet=wet;
    if(this.reduced)this.progress=Number(this.canVisit);
    this.draw();this.queue();
  }

  canTap(p:CloudPoint):boolean{return this.visible&&this.canVisit&&puddleContains(p);}
  tap(p:CloudPoint=PUDDLE):boolean{
    if(!this.canTap(p))return false;
    this.point={x:cloudClamp(p.x,PUDDLE.x-8,PUDDLE.x+8),y:cloudClamp(p.y,PUDDLE.y-2,PUDDLE.y+2)};
    this.ripple=0;this.draw();this.queue();
    return true;
  }
  private get canVisit():boolean{return !this.wet&&this.water>=VISIBLE_WATER;}

  private queue():void{
    if(this.frame!==undefined||!this.visible)return;
    if((this.wet&&this.water<1)||(!this.wet&&this.water>0)||this.ripple<1800||this.progress!==Number(this.canVisit))
      this.frame=requestAnimationFrame(this.tick);
    else this.last=undefined;
  }
  private readonly tick=(now:number):void=>{
    this.frame=undefined;
    if(!this.visible)return;
    const dt=this.last===undefined?16:Math.min(now-this.last,55);
    this.last=now;
    this.water=puddleWater(this.water,this.wet,dt,this.shaded);
    const active=this.canVisit;
    this.progress=this.reduced?Number(active):cloudClamp(this.progress+(active?dt:-dt)/hopTime,0,1);
    this.ripple=Math.min(1800,this.ripple+dt);
    this.draw();this.queue();
  };
  private surfacePath(c:CanvasRenderingContext2D,rx:number,ry:number):void {
    c.beginPath();
    c.moveTo(-rx,-.1*ry);
    c.bezierCurveTo(-.93*rx,-.84*ry,-.49*rx,-.75*ry,-.28*rx,-.89*ry);
    c.bezierCurveTo(.15*rx,-1.16*ry,.34*rx,-.59*ry,.69*rx,-.64*ry);
    c.bezierCurveTo(1.15*rx,-.72*ry,.99*rx,.59*ry,.65*rx,.73*ry);
    c.bezierCurveTo(.31*rx,1.03*ry,-.05*rx,.69*ry,-.38*rx,.93*ry);
    c.bezierCurveTo(-.78*rx,1.03*ry,-.99*rx,.51*ry,-rx,-.1*ry);
    c.closePath();
  }
  private draw():void{
    const c=this.ctx;
    c.clearRect(0,220,69,48);
    const present=this.water>=VISIBLE_WATER;
    const turned=this.canVisit&&this.ripple<1050;
    const water=present?(this.wet?'filling':'after-rain'):'dry';
    if(this.layer.dataset.puddle!==water)this.layer.dataset.puddle=water;
    const pose=this.progress===0?'hidden':this.progress<1?'hopping':turned?'looking':'waiting';
    if(this.layer.dataset.frogPose!==pose)this.layer.dataset.frogPose=pose;
    if(this.layer.dataset.puddleLight!==(this.shaded?'shade':'moon'))this.layer.dataset.puddleLight=this.shaded?'shade':'moon';
    const text=this.canVisit?(this.shaded?'薄雲遮住月光，雨蛙會多留一會兒。輕點水面看看牠。':'月光照著水窪，水會退得較快。可以拖薄雲替雨蛙遮陰。'):'';
    if(this.hint.textContent!==text)this.hint.textContent=text;
    if(present){
      const size=.45+.55*this.water,rx=18*size,ry=5.6*size;
      c.save();c.translate(PUDDLE.x,PUDDLE.y);c.globalAlpha=cloudClamp(this.water*2.4,.4,1);
      this.surfacePath(c,rx+1,ry+.9);c.fillStyle='#4d503a';c.fill();
      this.surfacePath(c,rx,ry);
      const wash=c.createLinearGradient(0,-ry,0,ry);
      wash.addColorStop(0,'#455c65');wash.addColorStop(.5,this.shaded?'#738a8c':'#9da99b');wash.addColorStop(1,this.shaded?'#a8a88a':'#d0bf94');
      c.fillStyle=wash;c.fill();
      c.save();c.clip();
      c.strokeStyle='#d3d4ab8f';c.lineWidth=.75;c.lineCap='round';
      c.beginPath();c.moveTo(-rx*.74,.3);c.quadraticCurveTo(-rx*.35,ry*.48,rx*.02,ry*.29);
      c.moveTo(rx*.04,-ry*.42);c.quadraticCurveTo(rx*.36,-ry*.58,rx*.78,-ry*.43);c.stroke();
      if(this.ripple<1100){
        const t=this.reduced?.5:this.ripple/1100;
        const r=2+t*17;
        c.strokeStyle=`rgba(248,244,201,${(1-t)*.88})`;
        c.lineWidth=1.05;c.beginPath();
        c.ellipse(this.point.x-PUDDLE.x,this.point.y-PUDDLE.y,r,r*.36,0,0,Math.PI*2);
        c.stroke();
      }
      c.restore();c.restore();
    }
    if(this.progress===0)return;
    if(!this.sprite.src)this.sprite.src=import.meta.env.BASE_URL+'art/visitors/frog.webp';
    if(!this.sprite.naturalWidth)return;
    const t=this.progress,x=localFrog.x-14*(1-t),y=localFrog.y-4*(1-t);
    const lift=t===1?0:Math.sin(t*Math.PI)*9;
    c.save();c.translate(x,y);
    c.fillStyle='#20231d88';c.beginPath();c.ellipse(0,0,8,2,0,0,Math.PI*2);c.fill();
    const turn=this.reduced?1:cloudClamp(this.ripple/140,0,1);
    const face=turned?-1+2*turn:-1;
    c.translate(0,-lift);c.scale(face<0?-1:1,1);
    const width=23*(.7+.3*Math.abs(face));
    c.drawImage(this.sprite,70,89,329,273,-width/2,-19,width,19);
    c.restore();
  }
}

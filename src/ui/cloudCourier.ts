import {CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,cloudClamp} from '@/engine/cloudNest';
import {courierPoint,COURIER_PERCH,COURIER_PORCH} from '@/engine/cloudCourier';

type Phase='waiting'|'crossing'|'delivered'|'returning';
type Frame=readonly [number,number,number,number];
const frames:readonly Frame[]=[[38,44,166,151],[258,22,183,181],[28,261,190,130],[252,261,205,141]];
const crossingMs=1950,returnMs=1610,leafMs=11000;

export class CloudCourierArt{
  private readonly ctx:CanvasRenderingContext2D;
  private readonly art=new Image();
  private phase:Phase='waiting';
  private clear=false;
  private active=false;
  private reduced=false;
  private armed=true;
  private age=0;
  private openFor=0;
  private closedFor=0;
  private leafAge=leafMs;
  private frame?:number;
  private last?:number;

  constructor(private readonly canvas:HTMLCanvasElement,private readonly note:HTMLElement){
    canvas.width=W*2;canvas.height=H*2;
    this.ctx=canvas.getContext('2d')!;
    this.ctx.setTransform(2,0,0,2,0,0);
    this.ctx.imageSmoothingQuality='high';
    this.art.addEventListener('load',()=>{if(this.active)this.draw();});
  }
  reset():void{
    this.stop();this.phase='waiting';this.armed=true;this.age=0;this.openFor=0;this.closedFor=0;this.leafAge=leafMs;
  }
  stop():void{
    this.active=false;
    if(this.frame!==undefined)cancelAnimationFrame(this.frame);
    this.frame=undefined;this.last=undefined;
  }
  update(clear:boolean,visible:boolean,reduced:boolean):void{
    this.clear=clear;this.reduced=reduced;
    if(!visible){this.stop();return;}
    this.active=true;
    if(!this.art.src)this.art.src=import.meta.env.BASE_URL+'art/visitors/bird.webp';
    this.draw();this.queue();
  }
  private queue():void{
    if(this.frame!==undefined||!this.active)return;
    const watching=this.phase==='waiting'?(this.clear?this.armed:!this.armed):this.phase!=='delivered'||this.clear||this.age<3800;
    if(watching||this.leafAge<leafMs)this.frame=requestAnimationFrame(this.tick);
    else this.last=undefined;
  }
  private readonly tick=(now:number):void=>{
    this.frame=undefined;
    if(!this.active)return;
    const dt=this.last===undefined?16:Math.min(54,now-this.last);
    this.last=now;this.age+=dt;this.leafAge=Math.min(leafMs,this.leafAge+dt);
    if(this.clear){this.openFor+=dt;this.closedFor=0;}
    else {this.closedFor+=dt;this.openFor=0;}
    if(this.phase==='waiting'){
      if(this.closedFor>450)this.armed=true;
      if(this.armed&&this.openFor>480){
        this.armed=false;
        if(this.reduced)this.land();
        else {this.phase='crossing';this.age=0;}
      }
    }else if(this.phase==='crossing'&&(this.age>=crossingMs||this.reduced)){
      this.land();
    }else if(this.phase==='delivered'&&this.age>3800&&this.openFor>480){
      this.phase=this.reduced?'waiting':'returning';this.age=0;
    }else if(this.phase==='returning'&&(this.age>=returnMs||this.reduced)){
      this.phase='waiting';this.age=0;
    }
    this.draw();this.queue();
  };
  private land():void{
    this.phase='delivered';this.age=0;this.leafAge=0;
  }
  private draw():void{
    const c=this.ctx;
    c.clearRect(0,0,W,H);
    const moving=this.phase==='crossing'||this.phase==='returning';
    if(this.canvas.dataset.courier!==this.phase)this.canvas.dataset.courier=this.phase;
    this.canvas.dataset.corridor=this.clear?'open':'fog';
    const message=this.phase==='crossing'?'拾光雀叼著金葉飛向苔屋。':
      this.leafAge<leafMs?'拾光雀在苔屋門前留了一片金葉。':
      this.clear?'右岸暖燈旁住著拾光雀。':'兩島之間的霧散開時，拾光雀會把金葉送到苔屋。';
    if(this.note.textContent!==message)this.note.textContent=message;
    if(this.leafAge<leafMs)this.leaf(COURIER_PORCH.x+5,COURIER_PORCH.y+5,Math.min(1,(leafMs-this.leafAge)/2200),1);
    if(!this.art.naturalWidth)return;
    const p=this.phase==='crossing'?courierPoint(cloudClamp(this.age/crossingMs,0,1)):
      this.phase==='returning'?courierPoint(1-cloudClamp(this.age/returnMs,0,1)):
      this.phase==='delivered'?COURIER_PORCH:COURIER_PERCH;
    if(moving&&!this.reduced&&this.phase==='crossing'){
      this.leaf(p.x-9,p.y-11,1,.60);
    }
    const frame=moving?(1+Math.floor(this.age/113)%2):this.phase==='delivered'&&this.age<420&&!this.reduced?3:0;
    const f=frames[frame];
    c.save();c.translate(p.x,p.y);c.scale(this.phase==='returning'||this.phase==='delivered'?1:-1,1);
    c.drawImage(this.art,...f,-14,-27,28,27);
    c.restore();
  }
  private leaf(x:number,y:number,opacity:number,scale:number):void{
    const c=this.ctx;
    c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha=opacity;
    const glow=c.createRadialGradient(0,0,0,0,0,15);
    glow.addColorStop(0,'#ffcf66aa');glow.addColorStop(.45,'#ffcd565c');glow.addColorStop(1,'#ffbf5000');
    c.fillStyle=glow;c.fillRect(-15,-15,30,30);c.rotate(-.35);
    c.fillStyle='#ffe2a3';c.strokeStyle='#a66c39';c.lineWidth=.65;
    c.beginPath();c.moveTo(-5,1);c.quadraticCurveTo(-1,-5,5,-2);
    c.quadraticCurveTo(2,4,-5,1);c.fill();c.stroke();
    c.beginPath();c.moveTo(-5,1);c.lineTo(3,-1.5);c.stroke();
    c.restore();
  }
}

import {
  advanceQingluan,newQingluanVisit,QINGLUAN_FLIGHT_MS,QINGLUAN_LETTER_MS,QINGLUAN_MIN_RAIN_MS,
  type QingluanStage
} from '@/engine/cloudQingluan';
import {CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H} from '@/engine/cloudNest';

type Hooks={stage:()=>number;witness:(stage:QingluanStage)=>void};
const EAVE={x:69,y:202};
const DURATION=QINGLUAN_FLIGHT_MS;

export class CloudQingluanArt{
  private readonly ctx:CanvasRenderingContext2D;
  private readonly sprites=Array.from({length:4},()=>new Image());
  private visit=newQingluanVisit();
  private active=false;
  private reduced=false;
  private raining=false;
  private frame?:number;
  private last?:number;

  constructor(private readonly canvas:HTMLCanvasElement,private readonly note:HTMLElement,private readonly hooks:Hooks){
    canvas.width=W*2;canvas.height=H*2;
    this.ctx=canvas.getContext('2d')!;
    this.ctx.setTransform(2,0,0,2,0,0);
    this.ctx.imageSmoothingQuality='high';
    this.sprites.forEach((im,i)=>{
      im.addEventListener('load',()=>{if(this.active){this.draw();this.queue();}});
      im.src=import.meta.env.BASE_URL+`art/cloud-nest/qingluan-${i}.webp`;
    });
  }

  stop():void{
    this.active=false;
    this.last=undefined;
    if(this.frame!==undefined)cancelAnimationFrame(this.frame);
    this.frame=undefined;
  }
  reset():void{
    this.stop();this.visit=newQingluanVisit();this.draw();
  }
  update(raining:boolean,active:boolean,reduced:boolean):void{
    this.raining=raining;
    this.reduced=reduced;
    if(!active){this.stop();return;}
    this.active=true;this.queue();
  }
  private queue():void{
    if(!this.active||this.frame!==undefined)return;
    const v=this.visit;
    if(v.phase!=='waiting'||(this.raining?v.wet<QINGLUAN_MIN_RAIN_MS:v.wet>0))
      this.frame=requestAnimationFrame(this.tick);
    else this.last=undefined;
  }
  private eaveVisible():boolean{
    const rect=this.canvas.getBoundingClientRect();
    const dialog=this.canvas.closest('dialog');
    if(!rect.height||!dialog)return false;
    const bounds=dialog.getBoundingClientRect();
    const header=dialog.querySelector('header')?.getBoundingClientRect().bottom??bounds.top;
    const y=rect.top+(EAVE.y/H)*rect.height;
    return y-29>Math.max(0,bounds.top,header)&&y+8<Math.min(innerHeight,bounds.bottom);
  }
  private readonly tick=(now:number):void=>{
    this.frame=undefined;
    if(!this.active)return;
    const dt=this.last===undefined?16:Math.min(54,now-this.last);
    this.last=now;
    const ready=this.sprites.every(i=>i.naturalWidth>0);
    const {visit,witness}=advanceQingluan(this.visit,{
      dt,raining:this.raining,visible:ready&&this.eaveVisible(),reduced:this.reduced,stage:this.hooks.stage()
    });
    this.visit=visit;
    this.draw();
    if(witness)this.hooks.witness(witness);
    this.queue();
  };
  private draw():void{
    const c=this.ctx,v=this.visit;
    c.clearRect(0,0,W,H);this.canvas.dataset.qingluan=v.phase;
    const message=v.phase==='arriving'?'雨停了，青鸞叼著一片濕葉飛來。':
      v.phase==='leaf'?'青鸞帶著濕葉落在苔屋屋簷。':
      v.phase==='letter'?'青鸞低下頭，把濕葉夾進信封。':
      v.phase==='perched'?(v.letter?'屋簷上留著青鸞剛封好的信。':'青鸞在屋簷上抖掉雨水。'):
      this.hooks.stage()===1?'再下一場小雨，看看青鸞回來會做什麼。':'雨停後，留意苔屋屋簷。';
    if(this.note.textContent!==message)this.note.textContent=message;
    if(v.phase==='waiting')return;
    const flying=v.phase==='arriving'||v.phase==='leaving';
    const progress=Math.min(1,v.age/DURATION);
    const t=v.phase==='leaving'?1-progress:progress;
    const eased=t*t*(3-2*t);
    const p=flying?{x:235+(EAVE.x-235)*eased,y:152+(EAVE.y-152)*eased-54*Math.sin(t*Math.PI)}:EAVE;
    const folding=v.phase==='letter'&&(this.reduced||v.age>=350);
    const image=this.sprites[flying?1+Math.floor(v.age/123)%2:folding?3:0];
    if(!image.naturalWidth)return;
    const bob=v.phase==='perched'&&!this.reduced&&v.age<750?Math.sin(v.age*.02)*Math.max(0,1-v.age/750):0;
    c.save();c.translate(p.x,p.y+bob);
    if(v.phase==='arriving')c.scale(-1,1);
    const width=flying?49:46;
    const height=width*image.naturalHeight/image.naturalWidth;
    // Images are tightly cropped but have long tail feathers. Anchor to the feet,
    // not the bounding-box center or the lowest tail plume.
    const anchor=flying?[.57,.75]:folding?[.70,.74]:[.78,.76];
    c.drawImage(image,-width*anchor[0],-height*anchor[1],width,height);
    if(v.phase==='arriving'||v.phase==='leaf'||(v.phase==='perched'&&!v.letter))
      this.leaf(flying?19:10,flying?-12:-16,.86);
    c.restore();
    if(v.phase==='letter'||(v.phase==='perched'&&v.letter)){
      this.envelope(p.x+14,p.y+4,v.phase==='perched'||this.reduced||v.age>=QINGLUAN_LETTER_MS-280);
      if(v.phase==='letter'&&!this.reduced&&v.age<QINGLUAN_LETTER_MS-280){
        const lower=Math.min(1,Math.max(0,(v.age-240)/775));
        this.leaf(p.x+11+3*lower,p.y-16+18*lower,1);
      }
    }
  }
  private leaf(x:number,y:number,a:number):void{
    const c=this.ctx;c.save();c.globalAlpha=a;c.translate(x,y);c.rotate(.34);
    c.fillStyle='#a6ce72';c.strokeStyle='#3e644f';c.lineWidth=.65;
    c.beginPath();c.moveTo(-1,-1);c.quadraticCurveTo(3,-6,8,-3);c.quadraticCurveTo(7,2,-1,-1);
    c.fill();c.stroke();c.strokeStyle='#e2e7a2';c.beginPath();c.moveTo(0,-1);c.lineTo(6,-2);c.stroke();
    c.fillStyle='#c0e6f4';c.beginPath();c.ellipse(7,3,.95,1.35,.14,0,Math.PI*2);c.fill();c.restore();
  }
  private envelope(x:number,y:number,sealed:boolean):void{
    const c=this.ctx;c.save();c.translate(x,y);c.rotate(.18);c.lineWidth=.65;c.strokeStyle='#926b52';
    c.fillStyle='#ffe6b7';c.fillRect(-6,-4,12,8);c.strokeRect(-6,-4,12,8);
    c.beginPath();c.moveTo(-6,-4);c.lineTo(0,sealed?1:-8);c.lineTo(6,-4);c.stroke();
    if(sealed){c.fillStyle='#ca7b57';c.beginPath();c.arc(0,1.5,1.45,0,2*Math.PI);c.fill();}
    c.restore();
  }
}

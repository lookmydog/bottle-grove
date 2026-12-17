import { CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,cloudClamp,type CloudCatRoutine } from '@/engine/cloudNest';

// The paws follow the narrow ledge in front of the painted moss cottage.
const porch={x:82,y:245};
const steps={x:117,y:249};
const duration=1180;
const positions:Record<CloudCatRoutine,number>={sheltering:0,porch:.54,moonlit:1};
type Frame=readonly [x:number,y:number,width:number,height:number];
const walking:readonly Frame[]=[
  [19,56,202,125],[248,55,206,126],[19,288,224,129],[248,287,206,131],
];

export class CloudCatArt {
  private readonly ctx:CanvasRenderingContext2D;
  private readonly walk=new Image();
  private readonly poses=new Image();
  private frame?:number;
  private last?:number;
  private age=1600;
  private position=positions.porch;
  private direction=1;
  private moving=false;
  private target=positions.porch;
  private showing=false;
  private reduced=false;

  constructor(private readonly canvas:HTMLCanvasElement){
    canvas.width=W*2;canvas.height=H*2;
    this.ctx=canvas.getContext('2d')!;
    this.ctx.setTransform(2,0,0,2,0,0);
    this.ctx.imageSmoothingQuality='high';
    for(const img of [this.walk,this.poses])img.addEventListener('load',()=>{if(this.showing)this.draw();});
  }
  reset():void{
    this.stop();
    this.target=positions.porch;this.position=positions.porch;this.direction=1;this.age=1600;this.moving=false;
  }
  stop():void{
    this.showing=false;
    if(this.frame!==undefined)cancelAnimationFrame(this.frame);
    this.frame=undefined;this.last=undefined;
  }
  update(routine:CloudCatRoutine,visible:boolean,reduced:boolean):void {
    const target=positions[routine];
    if(this.target!==target){
      this.target=target;
      this.moving=this.position!==target;
      this.age=0;
    }
    if(!visible){this.stop();return;}
    this.showing=true;this.reduced=reduced;
    if(!this.walk.src)this.walk.src=import.meta.env.BASE_URL+'art/visitors/cat.webp';
    if(!this.poses.src)this.poses.src=import.meta.env.BASE_URL+'art/cloud-nest/cat-routines.webp';
    if(reduced){
      if(this.frame!==undefined)cancelAnimationFrame(this.frame);
      this.frame=undefined;this.last=undefined;
      this.position=target;this.age=1600;this.moving=false;
    }
    this.draw();
    if(!reduced&&this.frame===undefined&&(this.moving||this.age<1600))
      this.frame=requestAnimationFrame(this.tick);
  }
  private readonly tick=(now:number):void=>{
    this.frame=undefined;
    if(!this.showing||this.reduced)return;
    const dt=this.last===undefined?16:Math.min(45,now-this.last);
    this.last=now;
    if(this.moving){
      this.direction=this.target>this.position?1:-1;
      this.position=cloudClamp(this.position+dt/duration*this.direction,Math.min(this.position,this.target),Math.max(this.position,this.target));
      this.moving=this.position!==this.target;
      this.age=this.moving?this.age+dt:0;
    }else this.age+=dt;
    this.draw();
    if(this.moving||this.age<1600)this.frame=requestAnimationFrame(this.tick);
    else this.last=undefined;
  };
  private draw():void{
    const c=this.ctx;
    c.clearRect(0,0,W,H);
    const x=porch.x+(steps.x-porch.x)*this.position;
    const y=porch.y+(steps.y-porch.y)*this.position;
    c.save();c.translate(x,y);
    const shadow=c.createRadialGradient(0,0,0,0,0,18);
    shadow.addColorStop(0,'#191725ac');shadow.addColorStop(1,'#19172500');
    c.save();c.scale(1,.21);c.fillStyle=shadow;c.fillRect(-18,-18,36,36);c.restore();
    const stretch=!this.reduced&&!this.moving&&this.position===1&&this.age<820;
    const resting=!this.moving&&this.position===1&&!stretch;
    this.canvas.dataset.catPose=this.moving?'walking':stretch?'stretching':resting?'resting':'sitting';
    if(this.moving||!this.poses.naturalWidth){
      if(this.walk.naturalWidth){
        const rect=walking[this.moving?Math.floor(this.age/145)%walking.length:1];
        const hop=this.moving?Math.sin(this.age/145*Math.PI)*.5:0;
        c.scale(this.moving?this.direction:1,1);
        c.drawImage(this.walk,...rect,-20,-23-hop,40,23);
      }
    }else{
      // Frame cells have a common ground anchor, independently of the cat's silhouette.
      const frame=stretch?1:resting?(!this.reduced&&this.age<1330?3:2):0;
      c.drawImage(this.poses,(frame%2)*256,Math.floor(frame/2)*256,256,256,-24,-43,48,48);
    }
    c.restore();
  }
}

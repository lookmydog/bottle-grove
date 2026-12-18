import { Container, Graphics } from 'pixi.js';
import { fenrirPose, type FenrirPatrol } from '@/engine/fenrirPatrol';
import { VisitorSprite } from './visitorSprite';

type Point = {x:number;y:number};
export class FenrirPatrolLayer extends Container {
  private readonly shadow=new Graphics().ellipse(0,0,19,4).fill({color:0x161525,alpha:.48});
  private readonly shimmer=new Graphics();
  private readonly waterMask=new Graphics().ellipse(0,0,14,5).fill(0xffffff);
  private body?: VisitorSprite;
  private mirror?: VisitorSprite;
  private scene?: FenrirPatrol;
  private project?: (x:number,y:number)=>Point;
  private age=0;
  private readonly reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private readonly canvas: HTMLCanvasElement) {
    super();
    this.visible=false;
    this.eventMode='none';
    this.addChild(this.waterMask,this.shadow,this.shimmer);
  }

  setScene(scene?: FenrirPatrol, project?: (x:number,y:number)=>Point):void {
    if (this.scene?.key===scene?.key) return;
    this.scene=scene;
    this.project=project;
    this.age=0;
    this.clearPresentation();
    if (scene&&!this.body) {
      this.body=new VisitorSprite('fenrir-patrol');
      this.mirror=new VisitorSprite('fenrir-patrol');
      this.body.anchor.set(.52,.90);
      this.mirror.anchor.set(.52,.90);
      this.mirror.mask=this.waterMask;
      this.addChildAt(this.mirror,1);
      this.addChildAt(this.body,this.children.length-1);
    }
  }

  private clearPresentation():void {
    if (!this.visible) return;
    this.visible=false;
    delete this.canvas.dataset.fenrirPhase;
  }

  replay():void { this.age=0; }

  advance(delta:number, watching:boolean):void {
    const {scene,project,body,mirror}=this;
    if (!watching||!scene||!project||!body||!mirror) { this.clearPresentation();return; }
    const strict=this.reduced.matches;
    this.age+=Math.max(0,Math.min(delta,50));
    const pose=fenrirPose(scene,this.age,strict);
    const base=project(pose.cell.x+.20,pose.cell.y+.60);
    const walk=pose.phase==='patrol'||pose.phase==='return';
    const pool=pose.phase==='reflection';
    const snow=pose.phase==='shake';
    this.position.set(base.x-4,base.y+7);
    const burst=snow?Math.max(0,1-Math.abs(pose.progress-.34)/.24):0;
    const flinch=!strict&&snow?Math.sin(this.age*.060)*burst:0;
    body.position.set(flinch*2,walk&&!strict?-Math.abs(Math.sin(this.age/85))*1.25:0);
    body.rotation=flinch*.065;
    this.visible=body.draw(pose.frame,68);
    body.scale.x*=pose.face;
    const art=this.shimmer.clear();
    mirror.visible=pool;
    if (pool) {
      // The wolf rests just off the front of the basin. Clip the inverted fur to the water.
      const water=project(scene.spring.x,scene.spring.y);
      const wx=water.x-this.x,wy=water.y-this.y-6;
      this.waterMask.position.set(wx,wy);
      mirror.position.set(wx-2,wy-6);
      mirror.alpha=.47;
      mirror.draw(2,38,.32);
      mirror.scale.set(-mirror.scale.x*pose.face,-mirror.scale.y);
      const ripple=strict?.45:pose.progress;
      for (let i=0;i<2;i++) {
        const p=(ripple*1.8+i*.49)%1;
        art.ellipse(wx+2,wy+.5,2+p*10,1+p*2.6)
          .stroke({color:0xaeecff,alpha:(1-p)*.65,width:.9});
      }
    }
    if (snow) {
      for (let i=0;i<12;i++) {
        const strength=strict?.59:Math.max(0,1-Math.abs(pose.progress-.43)/.35);
        const spread=strict?1:Math.min(1.26,Math.max(0,pose.progress-.10)*3.7);
        if (strength<=0) break;
        const dx=((i*13)%53-16)*spread*pose.face,dy=((i*17)%30-15)*spread+spread*spread*6;
        const x=pose.face*16+dx,y=-29+dy;
        art.circle(x,y,i%3===0?1.5:.8).fill({color:i%3===0?0xffe7bc:0xe2f9ff,alpha:strength});
      }
    }
    if (this.visible&&this.canvas.dataset.fenrirPhase!==pose.phase) this.canvas.dataset.fenrirPhase=pose.phase;
  }
}

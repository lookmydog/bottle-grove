import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { fenrirPose, fenrirTravelMs, type FenrirPatrol } from '@/engine/fenrirPatrol';
import { SILVER_HUMAN_ART, SILVER_UNBOUND_ART, silverInvitationBeat, type SilverPerformance } from '@/engine/silverInvitation';
import { VisitorSprite } from './visitorSprite';

type Point = {x:number;y:number};
const HUMAN_WIDTH = 68;
const THREAD_SCALE = HUMAN_WIDTH / 104; // Wrist coordinates were authored at 104px.
export class FenrirPatrolLayer extends Container {
  private readonly shadow=new Graphics().ellipse(0,0,19,4).fill({color:0x161525,alpha:.48});
  private readonly shimmer=new Graphics();
  private readonly waterMask=new Graphics().ellipse(0,0,14,5).fill(0xffffff);
  private readonly human=new Sprite();
  private readonly unbound=new Sprite();
  private humanArt?:Promise<boolean>;
  private paid?:{show:SilverPerformance;age:number};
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
    this.human.anchor.set(.49,.94);
    this.human.visible=this.unbound.visible=false;
    this.unbound.anchor.copyFrom(this.human.anchor);
    this.addChild(this.waterMask,this.shadow,this.human,this.unbound,this.shimmer);
  }

  setScene(scene?: FenrirPatrol, project?: (x:number,y:number)=>Point):void {
    if (this.scene?.key===scene?.key) return;
    this.scene=scene;
    this.project=project;
    this.age=0;
    this.endInvitation();
    this.clearPresentation();
    if (scene&&!this.body) {
      this.body=new VisitorSprite('fenrir-patrol');
      this.mirror=new VisitorSprite('fenrir-patrol');
      this.body.anchor.set(.52,.90);
      this.mirror.anchor.set(.52,.90);
      this.mirror.mask=this.waterMask;
      this.addChildAt(this.mirror,1);
      this.addChildAt(this.body,this.getChildIndex(this.human));
    }
  }

  private clearPresentation():void {
    if (!this.visible) return;
    this.visible=false;
    delete this.canvas.dataset.fenrirPhase;
  }

  get invitation():SilverPerformance|undefined { return this.paid?.show; }

  preloadHuman():Promise<boolean> {
    return this.humanArt??=Promise.all([Assets.load<Texture>(SILVER_HUMAN_ART),Assets.load<Texture>(SILVER_UNBOUND_ART)]).then(([before,after])=>{
      if(!before.width||!after.width||this.destroyed)return false;
      this.human.texture=before;
      this.unbound.texture=after;
      this.human.scale.set(HUMAN_WIDTH/before.width);
      this.unbound.scale.set(HUMAN_WIDTH/after.width);
      return true;
    }).catch(()=>{this.humanArt=undefined;return false;});
  }

  startInvitation(show:SilverPerformance):void {
    this.paid={show,age:0};
    delete this.canvas.dataset.fenrirPhase;
  }

  private endInvitation():void {
    this.paid=undefined;
    this.human.visible=this.unbound.visible=false;
    if(this.body)this.body.alpha=1;
    this.shimmer.clear();
    delete this.canvas.dataset.fenrirInvite;
    delete this.canvas.dataset.fenrirInvitePlace;
  }

  private advanceInvitation(delta:number,strict:boolean,project:(x:number,y:number)=>Point,body:VisitorSprite):boolean {
    const paid=this.paid;
    if(!paid)return false;
    paid.age+=Math.max(0,Math.min(delta,50));
    const {show,age}=paid,{patrol}=show;
    const {beat,progress}=silverInvitationBeat(age,patrol.trail.length,strict);
    if(beat==='done'){
      const natural=this.scene!;
      const stop=natural.trail.findIndex(({x,y})=>x===patrol.destination.x&&y===patrol.destination.y);
      this.age=stop>=0?fenrirTravelMs(natural.trail.length)*stop/(natural.trail.length-1):0;
      this.endInvitation();
      return false;
    }
    const walking=beat==='walk';
    const reveal=beat==='transform'?progress:beat==='return'?1-progress:walking?0:1;
    const travel=fenrirTravelMs(patrol.trail.length);
    const pose=fenrirPose(patrol,walking?progress*travel:travel,!walking);
    const at=project(pose.cell.x+.20,pose.cell.y+.60);
    this.position.set(at.x-4,at.y+7);
    body.position.set(0,walking&&!strict?-Math.abs(Math.sin(age/85))*1.25:0);
    body.rotation=0;
    this.visible=body.draw(pose.frame,68)||reveal>0;
    body.scale.x*=pose.face;
    body.alpha=1-reveal;
    this.mirror!.visible=false;
    const removed=beat==='rest'||beat==='return'?1:beat==='untie'?Math.max(0,Math.min(1,(progress-.42)/.25)):0;
    this.human.visible=reveal>0&&removed<1;
    this.unbound.visible=reveal>0&&removed>0;
    this.human.alpha=reveal;
    this.unbound.alpha=reveal*removed;
    this.unbound.y=this.human.y=strict?0:Math.sin(age/1100)*.5;
    if(this.canvas.dataset.fenrirInvite!==beat)this.canvas.dataset.fenrirInvite=beat;
    if(this.canvas.dataset.fenrirInvitePlace!==show.place)this.canvas.dataset.fenrirInvitePlace=show.place;

    const art=this.shimmer.clear(),warm=show.place==='lantern';
    const gold=warm?0xffdd9d:0xc4edff;
    if(walking)return true;
    art.ellipse(3,1,22,5).fill({color:gold,alpha:reveal*.22});
    if(beat==='transform'||beat==='return'){
      const pulse= Math.sin(progress*Math.PI);
      art.ellipse(0,-8,22+pulse*11,6+pulse*2).stroke({color:0xf6f3ff,alpha:pulse*.6,width:1});
    }
    if(beat==='untie'||beat==='rest'){
      // The thread moves away from the visible wrists and dissolves as she opens her hand.
      const pull=beat==='rest'?1:strict?.68:Math.min(1,Math.max(0,(progress-.12)/.77));
      const alive=beat==='rest' ? (1-progress)*.34 : 1-pull*.52;
      const x=(29+pull*21)*THREAD_SCALE,y=(-65+pull*(warm?17:25))*THREAD_SCALE;
      art.moveTo(28*THREAD_SCALE,-63*THREAD_SCALE)
        .quadraticCurveTo(34*THREAD_SCALE,(-65+pull*12)*THREAD_SCALE,x,y)
        .quadraticCurveTo(x+4*THREAD_SCALE,y+4*THREAD_SCALE,x+8*THREAD_SCALE,y+pull*3*THREAD_SCALE)
        .stroke({width:1.1,color:0xf1f9ff,alpha:alive*.90,cap:'round'});
      for(let i=0;i<8;i++){
        const dx=(i*17%27-10)*(strict?.65:pull);
        const dy=(i*13%17-8)*(strict?.65:pull);
        art.circle(x+dx*THREAD_SCALE,y+dy*THREAD_SCALE,i%3===0?1.3:.7).fill({color:i%3?0xf4f6ff:gold,alpha:alive*pull});
      }
      if(!warm){
        const pool=project(patrol.spring.x,patrol.spring.y);
        art.ellipse(pool.x-this.x+3,pool.y-this.y-6,6+pull*9,2+pull*3)
          .stroke({color:0xc4edff,alpha:alive*pull,width:1});
      }
    }
    return true;
  }

  replay():void { if(!this.paid)this.age=0; }

  advance(delta:number, watching:boolean):void {
    const {scene,project,body,mirror}=this;
    if (!watching||!scene||!project||!body||!mirror) { this.clearPresentation();return; }
    const strict=this.reduced.matches;
    if(this.advanceInvitation(delta,strict,project,body))return;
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

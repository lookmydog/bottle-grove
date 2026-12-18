import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { whiteFoxPose, type FoxWalk, type FoxPoint } from '@/engine/whiteFoxWalk';
import { VisitorSprite } from './visitorSprite';
import { FOX_HUMAN_ART, foxInvitationBeat, type FoxInvitation } from '@/engine/foxInvitation';

export class WhiteFoxLayer extends Container {
  private scene?: FoxWalk;
  private sprite?: VisitorSprite;
  private readonly human = new Sprite();
  private readonly leaves = new Graphics();
  private readyArt?: Promise<boolean>;
  private invited?: {show:FoxInvitation;age:number};
  private readonly ground = new Graphics().ellipse(0,0,16,4).fill({color:0x251929,alpha:.40});
  private projection?: (x:number,y:number)=>FoxPoint;
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private age = 0;
  private lastPhase = '';

  constructor(private readonly canvas: HTMLCanvasElement) {
    super();
    this.visible=false;
    this.eventMode='none';
    this.human.anchor.set(.56,.92);
    this.human.visible=false;
    this.human.eventMode='none';
    this.addChild(this.ground,this.human,this.leaves);
  }

  setScene(scene?: FoxWalk, project?: (x:number,y:number)=>FoxPoint):void {
    if(this.scene?.key===scene?.key)return;
    if(scene&&!this.sprite){
      this.sprite=new VisitorSprite('white-fox');
      this.sprite.anchor.set(.57,.92);
      this.addChildAt(this.sprite,1);
    }
    this.invited=undefined;
    this.human.visible=false;
    this.leaves.clear();
    delete this.canvas.dataset.foxInvite;
    this.scene=scene;
    this.projection=project;
    this.age=0;
    if(!scene)this.clearPresentation();
  }

  private clearPresentation():void {
    this.visible=false;
    if(this.lastPhase!=='') {
      this.lastPhase='';
      delete this.canvas.dataset.foxMode;
      delete this.canvas.dataset.foxPhase;
    }
  }

  get invitation():FoxInvitation|undefined { return this.invited?.show; }

  preloadHuman():Promise<boolean> {
    if(!this.readyArt) {
      this.readyArt=Assets.load<Texture>(FOX_HUMAN_ART).then(texture=>{
        if(!texture.width||!texture.height||this.destroyed)return false;
        this.human.texture=texture;
        this.human.scale.set(94/texture.width);
        return true;
      }).catch(()=>{
        this.readyArt=undefined;
        return false;
      });
    }
    return this.readyArt;
  }

  startInvitation(show:FoxInvitation):void {
    this.invited={show,age:0};
    this.lastPhase='';
    delete this.canvas.dataset.foxMode;
    delete this.canvas.dataset.foxPhase;
  }

  replay():void {
    if(!this.invited)this.age=0;
  }

  private advanceInvitation(delta:number):void {
    const invited=this.invited,project=this.projection,fox=this.sprite;
    if(!invited||!project||!fox)return;
    invited.age+=Math.max(0,Math.min(delta,50));
    const {show,age}=invited;
    const strict=this.reduced.matches;
    const {beat,progress}=foxInvitationBeat(age,show.trail.length,strict);
    if(beat==='done') {
      this.invited=undefined;
      const trail=this.scene!.trail;
      const here=trail.findIndex(p=>p.x===show.destination.x && p.y===show.destination.y);
      const naturalTravel=Math.max(1750,Math.min(5400,(trail.length-1)*670));
      // If invited to the spring while the usual stop is a lantern, carry on
      // from the same square instead of jumping to the lantern on the next beat.
      this.age=here>=0 ? naturalTravel*here/Math.max(1,trail.length-1):0;
      delete this.canvas.dataset.foxInvite;
      this.human.visible=false;
      this.leaves.clear();
      fox.alpha=1;
      return;
    }
    if(this.canvas.dataset.foxInvite!==beat) this.canvas.dataset.foxInvite=beat;
    const naturalWalkMs=Math.max(1750,Math.min(5400,(show.trail.length-1)*670));
    const pose=whiteFoxPose(show.trail,beat==='approach'?progress*naturalWalkMs:naturalWalkMs,beat!=='approach');
    const target=project(pose.cell.x+.30,pose.cell.y+.63);
    this.position.set(target.x-8,target.y+17);
    this.visible=true;
    const move=beat==='approach';
    fox.position.set(0,move&&!strict?-Math.abs(Math.sin(age/62))*1.5:0);
    const adult=beat==='human'?1:beat==='transform'?progress:beat==='return'?1-progress:0;
    fox.draw(pose.step,move?58:57);
    fox.scale.x*=pose.face;
    fox.alpha=1-adult;
    this.human.visible=adult>0;
    this.human.alpha=adult;
    this.human.y=strict?0:Math.sin(age/850)*.62;
    const leaves=this.leaves.clear();
    if(move||strict)return;
    const strength=beat==='human'?.38:Math.sin(Math.PI*progress)*.77;
    for(let i=0;i<10;i++) {
      const theta=i*.628+age*.0021;
      const x=Math.cos(theta)*(29+5*Math.sin(theta*2));
      const y=-25+Math.sin(theta)*12+(i%3)*7;
      leaves.moveTo(x,y).quadraticCurveTo(x+2,y-5,x+5,y-4)
        .quadraticCurveTo(x+5,y-.3,x,y).fill({color:i%2?0xffce7f:0xf3a660,alpha:strength});
    }
    leaves.ellipse(0,2,22+adult*4,4.5).stroke({color:0xffc36d,alpha:strength*.68,width:.9});
  }

  advance(delta:number, watching:boolean):void {
    if(!this.scene||!this.projection||!this.sprite||!watching){this.clearPresentation();return;}
    if(this.invited){this.advanceInvitation(delta);return;}
    const strict=this.reduced.matches;
    this.age+=Math.max(0,Math.min(delta,50));
    const pose=whiteFoxPose(this.scene.trail,this.age,strict);
    const base=this.projection(pose.cell.x+.30,pose.cell.y+.63);
    const moving=pose.phase==='walking'||pose.phase==='returning';
    const bob=strict?0:moving?Math.abs(Math.sin(this.age/57))*1.6:Math.sin(this.age/640)*.40;
    // Keep the ground visitor below the branch/window perches, even on a busy board.
    this.position.set(base.x-8,base.y+17);
    this.sprite.position.set(0,-bob);
    this.sprite.alpha=1;
    this.visible=this.sprite.draw(pose.step,moving?58:57);
    this.sprite.scale.x*=pose.face;
    const signature=this.scene.mode+':'+pose.phase;
    if(this.visible&&signature!==this.lastPhase) {
      this.lastPhase=signature;
      this.canvas.dataset.foxMode=this.scene.mode;
      this.canvas.dataset.foxPhase=pose.phase;
    }
  }
}

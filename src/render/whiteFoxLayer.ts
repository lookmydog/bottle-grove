import { Container, Graphics } from 'pixi.js';
import { whiteFoxPose, type FoxWalk, type FoxPoint } from '@/engine/whiteFoxWalk';
import { VisitorSprite } from './visitorSprite';

export class WhiteFoxLayer extends Container {
  private scene?: FoxWalk;
  private sprite?: VisitorSprite;
  private readonly ground = new Graphics().ellipse(0,0,16,4).fill({color:0x251929,alpha:.40});
  private projection?: (x:number,y:number)=>FoxPoint;
  private readonly reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  private age = 0;
  private lastPhase = '';

  constructor(private readonly canvas: HTMLCanvasElement) {
    super();
    this.visible=false;
    this.eventMode='none';
    this.addChild(this.ground);
  }

  setScene(scene?: FoxWalk, project?: (x:number,y:number)=>FoxPoint):void {
    if(this.scene?.key===scene?.key)return;
    if(scene&&!this.sprite){
      this.sprite=new VisitorSprite('white-fox');
      this.sprite.anchor.set(.57,.92);
      this.addChild(this.sprite);
    }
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

  replay():void {
    this.age=0;
  }

  advance(delta:number, watching:boolean):void {
    if(!this.scene||!this.projection||!this.sprite||!watching){this.clearPresentation();return;}
    const strict=this.reduced.matches;
    this.age+=Math.max(0,Math.min(delta,50));
    const pose=whiteFoxPose(this.scene.trail,this.age,strict);
    const base=this.projection(pose.cell.x+.30,pose.cell.y+.63);
    const moving=pose.phase==='walking'||pose.phase==='returning';
    const bob=strict?0:moving?Math.abs(Math.sin(this.age/57))*1.6:Math.sin(this.age/640)*.40;
    // Keep the ground visitor below the branch/window perches, even on a busy board.
    this.position.set(base.x-8,base.y+17);
    this.sprite.position.set(0,-bob);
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

import { Container, Graphics } from 'pixi.js';
import type { SquirrelGlide, SquirrelPoint } from '@/engine/lanternSquirrel';
import { SQUIRREL_FRAME, squirrelSVG, type SquirrelPose } from './squirrelArt';
import { VisitorSprite } from './visitorSprite';

type Project = (x:number,y:number)=>SquirrelPoint;
const clamp = (n:number)=>Math.max(0,Math.min(1,n));
const ease = (n:number)=>n*n*(3-2*n);

export class SquirrelGlideLayer extends Container {
  // Lightweight fallback when the painted atlas has not loaded yet.
  private glide = new Graphics().svg(squirrelSVG('glide'));
  private perch = new Graphics().svg(squirrelSVG('perch'));
  private groom = new Graphics().svg(squirrelSVG('groom'));
  private painted = new VisitorSprite('squirrel');
  private halo = new Graphics().ellipse(0,0,14,6).fill({color:0xf0bf7a,alpha:.19})
    .ellipse(0,0,8,3.6).fill({color:0x382927,alpha:.48});
  private subject = new Container();
  private reduced = matchMedia('(prefers-reduced-motion: reduce)');
  private plan: SquirrelGlide | null = null;
  private start = {x:0,y:0};
  private end = {x:0,y:0};
  private elapsed = 0;
  private witnessedMs = 0;

  constructor() {
    super();
    this.eventMode = 'none';
    this.painted.anchor.set(.58,.86);
    this.subject.addChild(this.glide,this.perch,this.groom,this.painted);
    this.addChild(this.halo,this.subject);
    this.visible = false;
  }

  setScene(plan: SquirrelGlide | null, project: Project): void {
    if (plan?.id === this.plan?.id) return;
    this.clearScene();
    this.plan = plan;
    if (!plan) return;
    const tree = project(plan.tree.x,plan.tree.y), stop = project(plan.landing.x,plan.landing.y);
    const facing = Math.sign(stop.x-tree.x) || 1;
    this.start={x:tree.x+facing*8,y:tree.y-58};
    this.end={x:stop.x+(plan.kind==='eave'?10:9),y:stop.y-(plan.kind==='eave'?27:8)};
    this.halo.position.set(this.end.x,this.end.y+4);
  }

  clearScene(): void {
    this.plan = null;
    this.visible = false;
    this.elapsed = 0;
    this.witnessedMs = 0;
  }

  advance(delta:number, watching:boolean, onscreen:(point:SquirrelPoint)=>boolean): boolean {
    if (!watching || !this.plan) {this.witnessedMs=0; return false;}
    const ms = Math.max(0,Math.min(delta,50));
    this.elapsed += ms;
    const rest = this.reduced.matches;
    // Offset the naturally recurring landing from the other nighttime visitors.
    const t = rest?3500:(this.elapsed + 11600) % 15000;
    const moving = t>=440 && t<2190;
    const landing = t>=2190 && t<6200;
    const f = ease(clamp((t-440)/1750));
    const alpha = rest?1:clamp((t-160)/360)*clamp((6900-t)/620);
    const look = !rest&&landing&&Math.floor((t-2190)/310)%4===2;
    this.visible = alpha>0;
    this.alpha = alpha;
    this.subject.position.set(this.start.x+(this.end.x-this.start.x)*f,
      this.start.y+(this.end.y-this.start.y)*f-Math.sin(Math.PI*f)*13+(this.plan.kind==='eave'&&look?-2:0));
    this.subject.scale.set((Math.sign(this.end.x-this.start.x)||1)*.96,.96);
    this.subject.rotation = moving ? Math.sin(Math.PI*f)*.09*(Math.sign(this.end.x-this.start.x)||1) : 0;
    const pose: SquirrelPose = moving?'glide':look?(this.plan.kind==='lantern'?'groom':'peek'):'perch';
    this.painted.anchor.y = moving ? .60 : .86;
    const hasPaint = this.painted.draw(SQUIRREL_FRAME[pose],50);
    this.glide.visible = !hasPaint && pose==='glide';
    this.groom.visible = !hasPaint && pose==='groom';
    this.perch.visible = !hasPaint && (pose==='perch' || pose==='peek');
    this.halo.alpha = f===1?.92:0;
    this.witnessedMs = landing&&alpha>.8&&onscreen(this.subject.position) ? this.witnessedMs+ms : 0;
    return this.witnessedMs>=450;
  }
}

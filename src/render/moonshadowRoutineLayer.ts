import { Container, Graphics } from 'pixi.js';
import type { GridPoint } from '@/engine/moonshadowWalk';
import type { MoonshadowRoutine } from '@/engine/moonshadowRoutine';
import { VisitorSprite } from './visitorSprite';

type Project = (x:number,y:number) => GridPoint;
const ease = (n:number) => n*n*(3-2*n);
const mix = (a:number,b:number,t:number) => a+(b-a)*t;
const fade = (n:number) => Math.max(0,Math.min(1,n));

/** Star-night animation only: no discoveries, keepsake callbacks or rewards. */
export class MoonshadowRoutineLayer extends Container {
  private readonly effect = new Graphics();
  private readonly body = new Container();
  private readonly shadow = new Graphics().ellipse(0,0,10,3).fill({color:0x091526,alpha:.56});
  private readonly painted = new VisitorSprite('cat');
  private readonly vector = new Graphics()
    .moveTo(-8,-5).quadraticCurveTo(-20,-6,-15,-14).stroke({color:0x887aa6,width:2.2,cap:'round'})
    .ellipse(-3,-5.5,8.2,4.8).fill(0x827197)
    .roundRect(-6,-3.5,2.3,4.6,1).roundRect(1,-3.5,2.3,4.6,1).fill(0x827197)
    .circle(6,-8,4.8).fill(0x9a85b2)
    .poly([2,-10,3,-17,7,-11,10,-16,11,-9]).fill(0x9a85b2)
    .circle(8,-8,1.1).fill(0xffe5a3);
  private readonly reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  private current?: MoonshadowRoutine;
  private walk: GridPoint[] = [];
  private target: GridPoint = {x:0,y:0};
  private age = 0;

  constructor() {
    super();
    this.eventMode = 'none';
    this.visible = false;
    this.painted.anchor.set(.52,.88);
    this.body.addChild(this.vector,this.painted);
    this.addChild(this.effect,this.shadow,this.body);
  }

  setScene(scene: MoonshadowRoutine | null, project: Project): void {
    if (this.current?.key === scene?.key) return;
    this.current = scene ?? undefined;
    this.walk = scene?.path.map(p=>project(p.x,p.y)) ?? [];
    if (scene) this.target = project(scene.target.x,scene.target.y);
    this.age = 0;
    this.effect.clear();
    this.visible = false;
  }

  advance(deltaMs:number, watching:boolean): void {
    const scene = this.current;
    if (!scene || !watching) { this.visible = false; return; }
    this.visible = true;
    this.age += Math.max(0,Math.min(50,deltaMs));
    const end = this.walk.length-1;
    const stop = this.walk[end];
    const beat = this.age % (end*470+4800);
    const travel = Math.max(0,(beat-280)/470);
    const walking = !this.reduce.matches && travel < end;
    const linger = this.reduce.matches ? 1600 : Math.max(0,(travel-end)*470);
    const i = Math.min(end,Math.floor(travel));
    const a = walking ? this.walk[i] : stop, b = walking ? this.walk[i+1] : stop;
    const fraction = walking ? ease(travel-i) : 0;
    const x = mix(a.x,b.x,fraction), y = mix(a.y,b.y,fraction);
    const face = Math.sign(walking ? b.x-a.x : this.target.x-stop.x) || 1;
    const bob = walking ? Math.sin(fraction*Math.PI)*1.8 : 0;
    const dip = !walking && !this.reduce.matches && scene.kind==='spring' ? Math.sin(fade(linger/1000)*Math.PI) : 0;
    this.body.position.set(x,y+2-bob+2*dip);
    this.body.scale.set(face,!walking && scene.kind==='lodge' ? .87 : 1);
    this.painted.rotation = dip*.17;
    this.vector.rotation = dip*.12;
    this.vector.visible = !this.painted.draw(walking ? Math.floor(beat/112)%4 : 0,34);
    this.shadow.position.set(x,y+3);
    this.effect.clear();
    if (walking) return;
    if (scene.kind==='spring') {
      const ripple = this.reduce.matches ? .65 : fade((linger-430)/1650);
      const alpha = this.reduce.matches ? .48 : .85*fade((linger-400)/260)*(1-ripple);
      this.effect.ellipse(mix(stop.x,this.target.x,.52),mix(stop.y,this.target.y,.52),6+ripple*11,2+ripple*5)
        .stroke({color:0xa9eaff,width:1.5,alpha});
    } else {
      const seated = this.reduce.matches ? .55 : .64*fade(linger/800);
      this.effect.ellipse(stop.x-4,stop.y+2,16,7).fill({color:0xffce8e,alpha:seated*.45});
      this.effect.ellipse(stop.x-4,stop.y+2,10,4).fill({color:0xffcd91,alpha:seated*.26});
    }
  }
}

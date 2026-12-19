import { Assets, Container, Graphics } from 'pixi.js';
import { frostFairyBeat, type FrostFairyVisit, type FrostPoint } from '@/engine/frostFairyVisit';
import { VisitorSprite } from './visitorSprite';
import { visitorAtlasUrl } from './visitorAtlas';
import type { FrostPaidVisit, FrostMotif } from '@/engine/frostInvitation';

const PI=Math.PI;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const eased=(t:number)=>t*t*(3-2*t);
const limit=(t:number)=>Math.max(0,Math.min(1,t));
const ice=0xa5e6fb, core=0xecfbff, iris=0x86b6ea;

export class FrostFairyLayer extends Container {
  private visit?:FrostFairyVisit;
  private readonly frost=new Graphics();
  private readonly glints=new Graphics();
  private sprite?:VisitorSprite;
  private project?:(x:number,y:number)=>FrostPoint;
  private readonly reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  private age=0;
  private invite?:{visit:FrostPaidVisit;age:number};
  private lastFrame=-100;
  private marker='';

  constructor(private readonly canvas:HTMLCanvasElement) {
    super();
    this.eventMode='none';
    this.visible=false;
    this.addChild(this.frost,this.glints);
  }

  setScene(visit?:FrostFairyVisit,project?:(x:number,y:number)=>FrostPoint):void {
    if(this.visit?.key===visit?.key)return;
    this.visit=visit;this.project=project;this.replay();
    if(!visit)this.hide();
  }

  get invitation():FrostPaidVisit|undefined { return this.invite?.visit; }

  async preload():Promise<boolean> {
    try { return Boolean(await Assets.load(visitorAtlasUrl('frost-fairy'))); }
    catch { return false; }
  }

  start(visit:FrostPaidVisit):void {
    this.invite={visit,age:0};
    this.lastFrame=-100;
    this.marker='';
  }

  end():void {
    if(!this.invite)return;
    this.invite=undefined;
    delete this.canvas.dataset.frostInvite;
    this.age=0;this.lastFrame=-100;this.marker='';
  }

  replay():void {
    if(!this.invite)this.age=0;
    this.lastFrame=-100;
  }

  private hide():void {
    this.visible=false;
    if(this.marker) {
      this.marker='';
      delete this.canvas.dataset.frostFairyMode;
      delete this.canvas.dataset.frostFairyStage;
    }
  }

  advance(dt:number,watching:boolean):void {
    if(!watching||!this.project){this.hide();return;}
    const scene=this.invite?.visit??this.visit;
    if(!scene){this.hide();return;}
    const {spring,cottage,cottageLevel}=scene;
    if(!this.sprite) {
      this.sprite=new VisitorSprite('frost-fairy');
      this.sprite.anchor.set(.50,.90);
      this.addChild(this.sprite);
    }
    const still=this.reduced.matches;
    const delta=Math.max(0,Math.min(dt,50));
    if(this.invite)this.invite.age+=delta;
    else this.age+=delta;
    const paid=this.invite;
    const paidTotal=still?7600:15300;
    if(paid&&paid.age>=paidTotal){this.end();this.hide();return;}
    const age=paid?.age??this.age;
    const {phase,progress,frost}=frostFairyBeat(age,Boolean(cottage),still);
    if(age-this.lastFrame<27)return;
    this.lastFrame=age;
    const p=this.project(spring.x,spring.y);
    const water={x:p.x+2,y:p.y-4};
    const q=cottage?this.project(cottage.x,cottage.y):water;
    // Window center differs from the other sanctuary roofs and bases.
    const win={x:q.x+(cottageLevel===3?14:cottageLevel===2?12:11),
      y:q.y-(cottageLevel===3?15:cottageLevel===2?14:11)};
    const sign=cottage&&win.x<water.x?-1:1;
    const takeoff={x:water.x-19*sign,y:water.y+8};
    // The pointing pose always works to the left of the pane so it can't cover its own frost.
    const perch={x:win.x-25,y:win.y+22};
    const hover=still?0:Math.sin(age/190)*1.7;
    let x=takeoff.x,y=takeoff.y+hover,face=sign;
    if(phase==='spring'&&!still) {
      const wobble=progress*PI*2;
      x=takeoff.x+Math.sin(wobble)*8;
      y=water.y+5+Math.cos(wobble)*2+hover;
    }
    if(phase==='flight'||phase==='home') {
      const t=eased(progress);
      const m=phase==='home'?1-t:t;
      x=mix(takeoff.x,perch.x,m);
      y=mix(takeoff.y,perch.y,m)-Math.sin(m*PI)*16+hover;
      face=(perch.x>=takeoff.x?1:-1)*(phase==='home'?-1:1);
    }
    if(phase==='paint'||phase==='window') {
      x=perch.x;y=perch.y+hover*.56;face=1;
    }
    this.sprite.position.set(x,y);
    this.visible=this.sprite.draw(phase==='paint'||phase==='window'?1:0,50);
    if(!this.visible)return;
    this.sprite.scale.x*=face;
    const marker=(cottage?'window':'spring')+':'+phase;
    if(paid)this.canvas.dataset.frostInvite=paid.visit.motif;
    if(marker!==this.marker) {
      this.marker=marker;
      this.canvas.dataset.frostFairyMode=cottage?'window':'spring';
      this.canvas.dataset.frostFairyStage=phase;
    }
    const paint=this.frost.clear(),spark=this.glints.clear();
    const alpha=Math.min(1,age/360);
    if(phase==='spring') this.paintSpring(paint,water,frost,still?0:age);
    else if(phase==='paint'||phase==='window'||phase==='home') {
      const opacity=paid&&still ? limit((paidTotal-age)/1300) : phase==='home'?frost:1;
      if(paid)this.paintInvitedWindow(paint,win,frost,opacity,paid.visit.motif,still?0:age);
      else this.paintRosette(paint,win,frost,opacity);
    }
    if(still)return;
    for(let i=0;i<5;i++){
      const t=(age/930+i*.21)%1;
      const area=phase==='paint'||phase==='window'?win:{x,y:y-15};
      const a=(.67-.55*t)*alpha;
      spark.star(area.x-8+((i*13)%23),area.y-7-t*11,4,1.55+i*.23,.8,PI*.25)
        .fill({color:i%2?ice:core,alpha:a});
    }
  }

  private paintSpring(g:Graphics,p:FrostPoint,amount:number,age:number):void {
    g.ellipse(p.x,p.y,17,7.4).fill({color:ice,alpha:amount*.20});
    for(let i=0;i<5;i++){
      const angle=i*1.36;
      const radius=7+i*2.7;
      const x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius*.56;
      const a=limit(amount*1.6-i*.12);
      g.poly([x-4,y+1,x-1,y-3,x+4,y-1,x+3,y+1,x,y+3])
        .fill({color:i%2?ice:iris,alpha:a*.84})
        .stroke({color:core,alpha:a*.75,width:.75});
      if(age&&i%2===0)g.circle(x+1,y-.7,.8).fill({color:core,alpha:a*(.6+.3*Math.sin(age/270+i))});
    }
  }

  private paintInvitedWindow(g:Graphics,p:FrostPoint,amount:number,opacity:number,motif:FrostMotif,age:number):void {
    const a=amount*opacity;
    const halo=age ? .92+.08*Math.sin(age/500) : 1;
    if(motif==='star'){
      g.ellipse(p.x,p.y,14,12).fill({color:0x7282ec,alpha:a*.36*halo});
      g.star(p.x,p.y,5,10*amount,4.2*amount,-PI/2)
        .fill({color:0xc2c4fb,alpha:a*.64}).stroke({color:0xf0e7ff,alpha:a,width:1.25});
      for(let i=0;i<6;i++){
        const angle=i*PI/3;
        g.star(p.x+Math.cos(angle)*13,p.y+Math.sin(angle)*10,4,1.8,.7,PI*.25)
          .fill({color:0xf1dbff,alpha:a*.84});
      }
      return;
    }
    g.ellipse(p.x,p.y,14,12).fill({color:0x78b5e8,alpha:a*.33*halo});
    for(let i=0;i<6;i++){
      const angle=i*PI/3,dx=Math.cos(angle),dy=Math.sin(angle);
      const x=p.x+dx*7*amount,y=p.y+dy*6*amount;
      g.ellipse(x,y,3.75*amount,3.15*amount).fill({color:ice,alpha:a*.61})
        .stroke({color:core,alpha:a*.93,width:1.12});
      g.circle(p.x+dx*13,p.y+dy*10,1.34).fill({color:core,alpha:a*.83});
    }
    g.circle(p.x,p.y,2.65*amount).fill({color:0xf8f5dd,alpha:a*.94});
  }

  private paintRosette(g:Graphics,p:FrostPoint,amount:number,opacity:number):void {
    g.ellipse(p.x,p.y,13,11).fill({color:ice,alpha:amount*opacity*.34});
    g.circle(p.x,p.y,2).fill({color:core,alpha:amount*opacity*.97});
    for(let i=0;i<6;i++){
      const theta=PI/6+i*PI/3;
      const drawn=limit(amount*1.9-i*.12);
      const length=10*drawn;
      if(!length)continue;
      const ux=Math.cos(theta),uy=Math.sin(theta)*.84;
      const outer={x:p.x+ux*length,y:p.y+uy*length};
      g.moveTo(p.x,p.y).lineTo(outer.x,outer.y).stroke({color:core,alpha:opacity*.94,width:1.18,cap:'round'});
      for(const sign of [-1,1]){
        const a=theta+sign*.74,bx=p.x+ux*length*.59,by=p.y+uy*length*.59;
        g.moveTo(bx,by).lineTo(bx+Math.cos(a)*length*.35,by+Math.sin(a)*length*.29)
          .stroke({color:ice,alpha:opacity,width:.92,cap:'round'});
      }
    }
  }
}

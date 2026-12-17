import { CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,cloudRainSurface,type CloudShower } from '@/engine/cloudNest';

const random=(n:number)=>{const r=Math.sin(n*125.473+91.77)*17358.576;return r-Math.floor(r);};
const drops=Array.from({length:54},(_,i)=>({side:(random(i+83)-.5),seed:random(i+111),slant:.8+random(i+7)*2}));
const leafTips=[[27,113],[42,119],[64,117],[82,119],[334,145],[353,151],[374,147],[394,156]] as const;

export class CloudDrizzle {
  private readonly ctx:CanvasRenderingContext2D;
  private wet=false;
  constructor(canvas:HTMLCanvasElement){
    canvas.width=W*2;canvas.height=H*2;
    this.ctx=canvas.getContext('2d')!;
    this.ctx.setTransform(2,0,0,2,0,0);
  }

  draw(shower:CloudShower|undefined,ms:number):void{
    const ctx=this.ctx;
    if(!shower){
      if(this.wet){
        ctx.canvas.width=W*2;
        ctx.setTransform(2,0,0,2,0,0);
        this.wet=false;
      }
      return;
    }
    this.wet=true;
    ctx.clearRect(0,0,W,H);
    const {x,y,width,strength}=shower;
    for(let i=0;i<Math.round(22+strength*31);i++){
      const {side,seed,slant}=drops[i];
      const px=x+side*width,hit=cloudRainSurface(px,y);
      const travel=Math.max(12,hit.y-y),p=(ms/(620+seed*540)+seed)%1;
      const py=y+p*travel,len=(3.5+seed*6)*Math.min(1,p*12);
      const fade=Math.min(1,p*13)*Math.min(1,(hit.y-py)/7)*(hit.type==='air'?Math.min(1,(H+5-py)/34):1);
      if(fade>0&&py<H){
        ctx.strokeStyle=`rgba(198,228,243,${(.27+strength*.34)*fade})`;
        ctx.lineWidth=.59+seed*.42;
        ctx.beginPath();ctx.moveTo(px+slant,py-len);ctx.lineTo(px,py);ctx.stroke();
      }
      if(p>.87&&hit.type!=='air'){
        const t=(p-.87)/.13,k=hit.type==='roof'?3.4:2;
        ctx.strokeStyle=hit.type==='roof'?`rgba(255,230,180,${.83*(1-t)})`:`rgba(189,226,242,${.59*(1-t)})`;
        ctx.lineWidth=.8;
        ctx.beginPath();ctx.moveTo(px-k*t,hit.y-3*t);ctx.lineTo(px,hit.y);ctx.lineTo(px+k*t,hit.y-2*t);ctx.stroke();
      }
    }
    for(const [lx,ly] of leafTips){
      if(y>=ly-16||Math.abs(x-lx)>width*.51)continue;
      const bary=.65+Math.sin(ms*.003+lx)*.26;
      ctx.fillStyle=`rgba(174,220,240,${bary})`;
      ctx.beginPath();ctx.ellipse(lx,ly+1.5,1.75,3.3,.22,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ebf6eab0';ctx.beginPath();ctx.arc(lx-.45,ly+.4,.65,0,Math.PI*2);ctx.fill();
    }
  }
}

export class CloudRainSound{
  private context?:AudioContext;
  private wet?:GainNode;
  private roof?:GainNode;
  private voices:AudioBufferSourceNode[]=[];
  private on=false;

  async enable():Promise<boolean>{
    try{
      const context=this.context??new AudioContext();
      this.context=context;
      if(!this.wet){
        this.wet=this.voice(context,false);
        this.roof=this.voice(context,true);
      }
      await context.resume();
      this.on=context.state==='running';
      return this.on;
    }catch{return false;}
  }

  private voice(c:AudioContext,roof:boolean):GainNode{
    const samples=c.createBuffer(1,Math.round(c.sampleRate*2.4),c.sampleRate);
    const data=samples.getChannelData(0);
    let smooth=0;
    const taps=roof?[.16,.49,.72,1.13,1.66,2.04,2.19]:[];
    for(let i=0;i<data.length;i++){
      const noise=Math.random()*2-1;
      smooth=(smooth+noise*.13)/1.13;
      const t=i/c.sampleRate;
      const envelope=roof?taps.reduce((sum,k)=>sum+(t>=k&&t<k+.16?Math.exp(-(t-k)*64):0),0):1;
      data[i]=(roof?noise*.57+smooth*.5:smooth)*envelope;
    }
    const node=c.createBufferSource();node.buffer=samples;node.loop=true;
    const filter=c.createBiquadFilter();filter.type='bandpass';filter.frequency.value=roof?2000:960;filter.Q.value=.85;
    const gain=c.createGain();gain.gain.value=0;
    node.connect(filter);filter.connect(gain);gain.connect(c.destination);node.start();
    this.voices.push(node);
    return gain;
  }

  update(shower:CloudShower|undefined,roofness:number):void{
    const now=this.context?.currentTime??0;
    const strength=this.on?(shower?.strength??0):0;
    this.wet?.gain.setTargetAtTime(strength*.12,now,.075);
    this.roof?.gain.setTargetAtTime(strength*roofness*.23,now,.065);
  }

  stop():void {
    this.on=false;
    const context=this.context;
    for(const source of this.voices){source.stop();source.disconnect();}
    this.voices=[];this.context=undefined;this.wet=undefined;this.roof=undefined;
    if(context)void context.close().catch(()=>{});
  }
}

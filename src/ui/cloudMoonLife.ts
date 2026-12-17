import { CLOUD_CANVAS_WIDTH as W,CLOUD_CANVAS_HEIGHT as H,cloudClamp } from '@/engine/cloudNest';

const beds=[
  [35,251,10,.81], [43,253,14,1], [107,249,13,1.04], [115,247,10,.75], [123,245,14,.85],
] as const;
const lights=[
  [288,215,8,6,.6],[305,204,11,5,1.7],[313,220,4,5,3.1],
  [328,211,8,9,2.7],[344,194,7,6,4.3],[367,202,10,8,1.3],[354,219,6,4,2.1],
] as const;

export class CloudMoonLifeArt{
  private readonly ctx:CanvasRenderingContext2D;
  constructor(canvas:HTMLCanvasElement){
    canvas.width=W*2;canvas.height=H*2;
    this.ctx=canvas.getContext('2d')!;
    this.ctx.setTransform(2,0,0,2,0,0);
  }
  draw(flower:number,fireflies:number,ms:number):void{
    const c=this.ctx;
    c.clearRect(0,0,W,H);
    beds.forEach(([x,y,h,scale],i)=>{
      const step=cloudClamp((flower-i*.054)/(.82-i*.024),0,1);
      const open=step*step*(3-2*step);
      c.save();c.translate(x,y);c.scale(scale,scale);
      c.lineCap='round';c.strokeStyle='#596447';c.lineWidth=1.12;
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(1,-h*.61,-1,-h);c.stroke();
      const leaf=c.createLinearGradient(-6,-9,5,-3);
      leaf.addColorStop(0,i%2?'#a29a65':'#8d9262');leaf.addColorStop(1,'#586848');c.fillStyle=leaf;
      c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(-7,-5,-7,-9);c.quadraticCurveTo(-2,-9,0,-3);c.fill();
      c.beginPath();c.moveTo(0,-6);c.quadraticCurveTo(5,-11,7,-9);c.quadraticCurveTo(5,-5,0,-6);c.fill();
      c.translate(-1,-h);
      if(open>.03){
        const aura=c.createRadialGradient(0,-2,0,0,-2,12);
        aura.addColorStop(0,`rgba(250,230,184,${open*.24})`);aura.addColorStop(1,'#ffe9b400');
        c.fillStyle=aura;c.fillRect(-12,-14,24,24);
      }
      for(let j=0;j<5;j++){
        c.save();c.rotate((j-2)*(.16+open*.48));
        const height=3.7+open*2.6+j%2,wide=.85+open*1.47;
        c.fillStyle=j%2?'#f3e2bb':'#ddd5c1';
        c.strokeStyle='#97856a';c.lineWidth=.25;
        c.beginPath();c.moveTo(0,1.25);c.bezierCurveTo(-wide,-2,-wide,-height*.86,0,-height);
        c.bezierCurveTo(wide,-height*.86,wide,-2,0,1.25);c.fill();c.stroke();c.restore();
      }
      c.fillStyle=open>.3?'#f0c184':'#8a8e5a';
      c.beginPath();c.ellipse(0,0,1.35+open*.83,1.04+open*.37,0,0,Math.PI*2);c.fill();
      c.restore();
    });
    if(fireflies<.01)return;
    for(const [x,y,ax,ay,phase] of lights){
      const t=ms*.0013+phase;
      const px=x+ax*Math.sin(t),py=y+ay*Math.cos(t*.83);
      const pulse=(.63+.3*Math.sin(t*.68+phase))*fireflies;
      const glow=c.createRadialGradient(px,py,0,px,py,8);
      glow.addColorStop(0,`rgba(253,233,155,${pulse*.57})`);
      glow.addColorStop(.27,`rgba(249,214,128,${pulse*.42})`);glow.addColorStop(1,'#f9d68000');
      c.fillStyle=glow;c.fillRect(px-8,py-8,16,16);
      c.fillStyle=`rgba(255,247,190,${Math.min(1,pulse*1.7)})`;
      c.beginPath();c.arc(px,py,1.05+pulse*.65,0,Math.PI*2);c.fill();
    }
  }
}

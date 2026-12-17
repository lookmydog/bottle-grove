export const NEST_WINDS = ['outbound','returning','rising'] as const;
export const NEST_LANDINGS = ['eave','lantern','cloud','crown'] as const;
export type NestWind = typeof NEST_WINDS[number];
export type LeafSocket = 'eave' | 'gap';
export type NestLanding = typeof NEST_LANDINGS[number];
export type NestChoice = 'invite' | 'wait';
export type BellSocket = 'valley' | 'crown';
export type PadSocket = 'shore' | 'cloud';
export interface NestLayout { leaf: LeafSocket; bell: BellSocket; pad: PadSocket }
export interface CloudNestSave { wind: NestWind; layout: NestLayout; seen: readonly NestLanding[]; painting?:CloudPainting }
export const NEST_PRESETS = {
  lantern: { title:'暖燈夜航', wind:'outbound', layout:{leaf:'eave',bell:'valley',pad:'shore'} },
  cloud: { title:'棉雲渡口', wind:'outbound', layout:{leaf:'eave',bell:'valley',pad:'cloud'} },
  crown: { title:'高枝聽風', wind:'rising', layout:{leaf:'eave',bell:'crown',pad:'shore'} },
} as const satisfies Record<string,{title:string; wind:NestWind; layout:NestLayout}>;
export const NEST_DEFAULT = NEST_PRESETS.lantern;
export const NEST_TALE_TITLE = '風停以前，燈留著';

export const NEST_TALES = {
  lantern: {
    title:NEST_TALE_TITLE, required:['eave','lantern'],
    opening: [
      '近處屋簷下，牠把鼻尖往外探了一點。對岸那盞燈，剛好亮到能照出一小截空枝。',
      '你挪開擋風葉。雲縫裡透進一陣順風，飛鼠攏起尾巴，在下一陣風來以前張開滑翔膜。',
      '落地後牠沒急著回頭，只用前爪把沾在尾尖的樹屑一點點梳掉。你要敲一下欄杆，還是陪牠坐一會兒？'
    ],
    choices:['輕敲欄杆','陪牠坐一會兒'],
    ending: {
      invite: ['你輕敲欄杆。牠豎起耳朵，卻沒有立刻飛回來，只朝這端伸了個懶腰。','你把手收回來，留了一截空枝。牠想回來的時候，自然有地方落腳。'],
      wait: ['你沒有出聲。風小下來，對岸的暖燈照著牠放鬆的尾巴，像一小團還沒收起來的毛毯。','今晚不用飛第二趟。燈留著就好。']
    }
  },
  cloud: {
    title:'借一角雲睡', required:['cloud'],
    opening:[
      '棉雲墊往下陷了一點。飛鼠原本把爪子縮著，等發現墊子沒有散開，才放心把整條尾巴放下來。',
      '一小團雲沾在牠耳尖。牠甩了兩下，沒甩掉，乾脆歪著頭靠在墊邊。',
      '風鈴還在下面響。你可以撥掉牠耳尖那團雲，或把那一角墊子留給牠。'
    ],
    choices:['替牠撥掉雲絮','把墊子讓給牠'],
    ending:{
      invite:['你伸手時，牠先縮了一下，然後自己把耳朵往你手邊送。','雲絮飄走了。牠挪開半個身位，好像那一小塊空地原本就留給你。'],
      wait:['你挪到風鈴聽不太見的地方。回頭時，牠的尾巴已經蓋住鼻子。','耳尖那團雲沒有走，和牠一起打了個小盹。']
    }
  },
  crown:{
    title:'鈴響一次就好', required:['crown'],
    opening:[
      '最高的樹枝上沒有暖燈。飛鼠落在暗處，抬起一隻爪子，等風鈴自己靠過來。',
      '第一下鈴聲很輕，連遠處的雲都沒有動。牠轉頭確認你也聽見了，才收起爪子。',
      '下一陣上升風正要來。你想跟牠合奏一聲，還是把這個安靜的地方還給牠？'
    ],
    choices:['也輕碰一次','讓樹梢安靜下來'],
    ending:{
      invite:['你的那一下比牠慢半拍。飛鼠沒有催，尾巴在枝上掃了一小圈。','你們只合奏了一次，卻記得清楚是哪一陣風。'],
      wait:['你沒有再碰鈴。牠沿著枝條往高處走了兩步，坐到最靠近月亮的地方。','一聲就夠了。剩下的夜色不必填滿。']
    }
  }
} as const satisfies Record<string,{title:string;required:readonly NestLanding[];opening:readonly string[];choices:readonly [string,string];ending:Record<NestChoice,readonly string[]>}>;
export type NestTaleId = keyof typeof NEST_TALES;
export const NEST_TALE=NEST_TALES.lantern;

function clean<T extends string>(x:unknown, choices:readonly T[], fallback:T):T {
  return choices.includes(x as T)?x as T:fallback;
}
export function normalizeCloudNest(raw:unknown): CloudNestSave|undefined {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
  const s=raw as Record<string,unknown>;
  const l=s.layout&&typeof s.layout==='object'&&!Array.isArray(s.layout)?s.layout as Record<string,unknown>:{};
  const seen=new Set(Array.isArray(s.seen)?s.seen.slice(0,32):[]);
  const painting=normalizeCloudPainting(s.painting);
  return {
    ...(painting?{painting}:{}),
    wind:clean(s.wind,NEST_WINDS,NEST_DEFAULT.wind),
    layout:{leaf:clean(l.leaf,['eave','gap'],'eave'),bell:clean(l.bell,['valley','crown'],'valley'),pad:clean(l.pad,['shore','cloud'],'shore')},
    seen:NEST_LANDINGS.filter(v=>seen.has(v))
  };
}

export function planCloudNest(wind:NestWind, choice:NestLayout|LeafSocket):{landing:NestLanding;note:string} {
  const {leaf,bell,pad}=typeof choice==='string'?{...NEST_DEFAULT.layout,leaf:choice}:choice;
  if(wind==='returning')return {landing:'eave',note:'回風從對岸吹回來，飛鼠會沿短路到近處屋簷。'};
  if(leaf==='gap')return {landing:'eave',note:'擋風葉截住雲縫的氣流，飛鼠改去屋簷。'};
  if(wind==='rising'&&bell==='crown')return {landing:'crown',note:'高枝的風鈴標出上升風口，飛鼠會借風上去碰鈴。'};
  if(pad==='cloud')return {landing:'cloud',note:'棉雲墊在雲島上，飛鼠有地方停下來蹭雲休息。'};
  if(wind==='rising')return {landing:'eave',note:'上升風在，但高枝還沒掛風鈴，雲島也沒有軟墊。牠會先去屋簷。'};
  return {landing:'lantern',note:'雲縫沒被擋住，順風會把飛鼠送到對岸暖燈。'};
}

export function rememberCloudLanding(seen:readonly NestLanding[],landing:NestLanding):readonly NestLanding[] {
  return seen.includes(landing)?seen:[...seen,landing];
}
export function canReadNestTale(seen:readonly NestLanding[],tale:NestTaleId='lantern'):boolean {
  return NEST_TALES[tale].required.every(site=>seen.includes(site));
}
export function nextNestWind(wind:NestWind):NestWind {
  return NEST_WINDS[(NEST_WINDS.indexOf(wind)+1)%NEST_WINDS.length];
}

export interface CloudPoint { x:number; y:number }
export interface PaintedCloud extends CloudPoint { stretch:number; cuts:CloudPoint[] }
export type CloudPainting = PaintedCloud[];
export const CLOUD_CANVAS_WIDTH=400;
export const CLOUD_CANVAS_HEIGHT=366;
export const CLOUD_BRUSH_RADIUS=26;
export const CLOUD_SHAPES=[
  {x:223,y:101,rx:86,ry:31,tint:0},
  {x:93,y:135,rx:61,ry:25,tint:1},
  {x:304,y:193,rx:85,ry:32,tint:2},
] as const;

export const cloudClamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));
export function newCloudPainting():CloudPainting {
  return CLOUD_SHAPES.map(({x,y})=>({x,y,stretch:1,cuts:[]}));
}
function numericIn(value:unknown,min:number,max:number,fallback:number):number{
  return typeof value==='number'&&Number.isFinite(value)?cloudClamp(value,min,max):fallback;
}
export function normalizeCloudPainting(raw:unknown):CloudPainting|undefined {
  if(!Array.isArray(raw)||raw.length!==CLOUD_SHAPES.length)return;
  return CLOUD_SHAPES.map((shape,i)=>{
    const entry=raw[i] as Partial<PaintedCloud>|null;
    return {
      x:numericIn(entry?.x,8,392,shape.x),y:numericIn(entry?.y,37,276,shape.y),
      stretch:numericIn(entry?.stretch,.55,1.9,1),
      cuts:Array.isArray(entry?.cuts)?entry.cuts.slice(-160).flatMap(p=>{
        if(typeof p?.x!=='number'||typeof p.y!=='number'||!Number.isFinite(p.x)||!Number.isFinite(p.y))return [];
        return [{x:cloudClamp(p.x,-300,300),y:cloudClamp(p.y,-95,95)}];
      }):[]
    };
  });
}
export function editCloudPosition(cloud:PaintedCloud,origin:PaintedCloud,delta:CloudPoint,edge:0|-1|1,rx:number):void{
  if(!edge){
    cloud.x=cloudClamp(origin.x+delta.x,8,392);
    cloud.y=cloudClamp(origin.y+delta.y,37,276);
  }else{
    cloud.stretch=cloudClamp(origin.stretch+edge*delta.x/(rx*1.7),.55,1.9);
    cloud.x=cloudClamp(origin.x+edge*rx*(cloud.stretch-origin.stretch)*.52,8,392);
    cloud.y=cloudClamp(origin.y+delta.y*.26,37,276);
  }
}
export function cloudHit(painting:CloudPainting,p:CloudPoint):{index:number;edge:0|-1|1}|undefined{
  for(let i=painting.length-1;i>=0;i--){
    const c=painting[i],shape=CLOUD_SHAPES[i],x=(p.x-c.x)/(shape.rx*c.stretch),y=(p.y-c.y)/shape.ry;
    if(x*x+y*y>1.05)continue;
    if(c.cuts.some(cut=>Math.hypot(p.x-c.x-cut.x*c.stretch,p.y-c.y-cut.y)<CLOUD_BRUSH_RADIUS*.64))continue;
    return {index:i,edge:Math.abs(x)<.58?0:x<0?-1:1};
  }
}
export function brushCloudPainting(painting:CloudPainting,from:CloudPoint,to:CloudPoint):boolean{
  const dx=to.x-from.x,dy=to.y-from.y,steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/11));
  let changed=false;
  for(let n=0;n<=steps;n++){
    const x=from.x+dx*n/steps,y=from.y+dy*n/steps;
    painting.forEach((c,i)=>{
      const shape=CLOUD_SHAPES[i],localX=(x-c.x)/c.stretch,localY=y-c.y;
      if((localX/(shape.rx+CLOUD_BRUSH_RADIUS))**2+(localY/(shape.ry+CLOUD_BRUSH_RADIUS))**2>1)return;
      if(c.cuts.some(cut=>Math.hypot((localX-cut.x)*c.stretch,localY-cut.y)<10))return;
      if(c.cuts.length>=160)c.cuts.shift();
      c.cuts.push({x:localX,y:localY});changed=true;
    });
  }
  return changed;
}

export interface CloudShower { x:number; y:number; width:number; strength:number }
export type RainSurface='roof'|'leaves'|'moss'|'air';

function cloudHasRainBody(c:PaintedCloud,shape:typeof CLOUD_SHAPES[number],x:number,y:number):boolean{
  const dx=x-c.x,dy=y-c.y;
  if((dx/(shape.rx*c.stretch*.91))**2+(dy/(shape.ry*.79))**2>1)return false;
  return !c.cuts.some(cut=>Math.hypot(dx-cut.x*c.stretch,dy-cut.y)<CLOUD_BRUSH_RADIUS*.8);
}
/** An appreciable area of both clouds must overlap; grazes and swept-out gaps do not count. */
export function cloudShower(painting:CloudPainting):CloudShower|undefined{
  let shower:CloudShower|undefined;
  let best=0;
  for(let i=0;i<painting.length;i++)for(let j=i+1;j<painting.length;j++){
    const a=painting[i],b=painting[j],sa=CLOUD_SHAPES[i],sb=CLOUD_SHAPES[j];
    const left=Math.max(9,a.x-sa.rx*a.stretch*.91,b.x-sb.rx*b.stretch*.91);
    const right=Math.min(391,a.x+sa.rx*a.stretch*.91,b.x+sb.rx*b.stretch*.91);
    const top=Math.max(a.y-sa.ry*.79,b.y-sb.ry*.79);
    const bottom=Math.min(a.y+sa.ry*.79,b.y+sb.ry*.79);
    if(right-left<32||bottom-top<16)continue;
    let total=0,sum=0,minX=400,maxX=0,base=0;
    for(let x=Math.ceil(left/6)*6;x<=right;x+=6)for(let y=Math.ceil(top/6)*6;y<=bottom;y+=6){
      if(!cloudHasRainBody(a,sa,x,y)||!cloudHasRainBody(b,sb,x,y))continue;
      total++;sum+=x;minX=Math.min(minX,x);maxX=Math.max(maxX,x);base=Math.max(base,y);
    }
    if(total<19||total<=best)continue;
    best=total;
    shower={x:sum/total,y:base-4,width:cloudClamp(maxX-minX,36,92),strength:cloudClamp((total-15)/72,.24,1)};
  }
  return shower;
}

export function cloudRainSurface(x:number,startY:number):{y:number;type:RainSurface} {
  // Ledges, crowns and roof match the watercolor area's landmarks in the 400×366 view.
  if(x>=313&&x<=399&&startY<143){
    const canopy=104+Math.abs(x-369)*.57;
    return {y:Math.max(startY+5,canopy),type:'leaves'};
  }
  if(x>=15&&x<=103&&startY<111){
    const canopy=63+Math.abs(x-49)*.73;
    return {y:Math.max(startY+5,canopy),type:'leaves'};
  }
  if(x>=47&&x<=102){
    const roof=199+Math.abs(x-74)*.78;
    if(startY<roof-4)return {y:roof,type:'roof'};
  }
  const ground=x<=147?253-Math.max(0,x-99)*.32:x>=262?236-(x-262)*.22:380;
  return ground>startY+4?{y:ground,type:ground===380?'air':'moss'}:{y:380,type:'air'};
}

export type MoonBeam = {x:number;shade:number};
export type MoonBanks = {flowers:number;fireflies:number};
export type MoonLife = {flowers:boolean;fireflies:boolean};

/** One set of rays feeds the image and the two banks' reactions. */
export function sampleMoonBeams(alpha:(x:number,y:number)=>number):MoonBeam[]{
  const levels=[91,103,115,128,141,158,177,194,204];
  return Array.from({length:35},(_,i)=>{
    const x=32+i*10;
    const shade=levels.reduce((acc,y)=>{
      const at=228+(x-228)*(y-87)/143;
      const a=(alpha(at-3,y)+alpha(at,y)+alpha(at+3,y))/3;
      return acc*(1-a*(y<150?.55:.14));
    },1);
    return {x,shade};
  });
}
export function moonRayIntensity(shade:number):number{
  return Math.max(0,(shade-.24)/.76)**1.7;
}
export function lightAtMoonBanks(beams:readonly MoonBeam[]):MoonBanks {
  const mean=(from:number,to:number)=>{
    const area=beams.filter(({x})=>x>=from&&x<=to);
    return area.length?area.reduce((sum,b)=>sum+moonRayIntensity(b.shade),0)/area.length:0;
  };
  return {flowers:mean(57,127),fireflies:mean(283,354)};
}
export function moonLifeAt(banks:MoonBanks,previous:MoonLife):MoonLife {
  // Different wake/sleep thresholds keep effects steady when the cloud edge grazes the light.
  return {flowers:banks.flowers>=(previous.flowers?.18:.27),
    fireflies:banks.fireflies>=(previous.fireflies?.18:.24)};
}

/** A thin veil softens stars; thick clouds hide them altogether. */
export function starlightThroughCloud(opacity:number):number {
  return (1-cloudClamp(opacity/.82,0,1))**1.65;
}

export type CloudCatRoutine = 'porch'|'sheltering'|'moonlit';

/** The tree can intercept drizzle, but the cat retreats if it reaches the roof or its path. */
export function cloudCatRoutine(shower:CloudShower|undefined,leftMoonlit:boolean):CloudCatRoutine {
  if(shower){
    let wet=0;
    for(let i=0;i<13;i++){
      const x=shower.x+(i/12-.5)*shower.width;
      if(x<47||x>136)continue;
      const {type}=cloudRainSurface(x,shower.y);
      if(type==='roof'||type==='moss')wet++;
    }
    if(wet>=3)return 'sheltering';
  }
  return leftMoonlit?'moonlit':'porch';
}

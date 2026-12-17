import type { Graphics } from 'pixi.js';

const pine=0x295547, tips=0x4d8167, ink=0x203a36, snow=0xe5eee4, ice=0x94bfc0;
const red=0xb44848, darkRed=0x753334, gold=0xe5b872, cream=0xffdf9d;
const tan=0xc19666, wood=0x745341;

const line=(g:Graphics,x:number,y:number,u:number,v:number,color:number,width=1.3,alpha=1)=>
  g.moveTo(x,y).lineTo(u,v).stroke({color,width,alpha,cap:'round'});
const spark=(g:Graphics,x:number,y:number,r:number)=>
  g.poly([x,y-r,x+r*.24,y-r*.25,x+r,y,x+r*.24,y+r*.25,x,y+r,x-r*.24,y+r*.25,x-r,y,x-r*.24,y-r*.25])
    .fill(cream);
const gift=(g:Graphics,x:number,y:number,w:number,h:number,color:number,ribbon:number)=>{
  g.poly([x-w/2,y-h,x+w/2,y-h,x+w/2,y,x-w/2,y]).fill(color).stroke({color:ink,width:.9});
  g.poly([x-w/2,y-h,x-w/2+4,y-h-3,x+w/2+4,y-h-3,x+w/2,y-h]).fill(color).stroke({color:ribbon,width:.7});
  g.poly([x+w/2,y-h,x+w/2+4,y-h-3,x+w/2+4,y-3,x+w/2,y]).fill({color:ink,alpha:.75});
  g.rect(x-1,y-h,2,h).fill(ribbon);
  line(g,x-w/2,y-h*.67,x+w/2,y-h*.67,ribbon,1);
  g.moveTo(x,y-h-1).quadraticCurveTo(x-7,y-h-8,x-4,y-h-3)
    .quadraticCurveTo(x,y-h-2,x,y-h-1).quadraticCurveTo(x+7,y-h-8,x+5,y-h-3).stroke({color:ribbon,width:1.2});
};
const berry=(g:Graphics,x:number,y:number,r:number)=>{
  g.circle(x,y,r).fill(red);
  g.circle(x-r*.25,y-r*.32,r*.28).fill(0xffac91);
};
const bell=(g:Graphics,x:number,y:number,scale=1)=>{
  g.moveTo(x-4*scale,y).quadraticCurveTo(x-3.2*scale,y-1.8*scale,x-2.6*scale,y-5*scale)
    .quadraticCurveTo(x,y-8*scale,x+2.6*scale,y-5*scale).quadraticCurveTo(x+3.2*scale,y-2*scale,x+4*scale,y)
    .closePath().fill(gold).stroke({color:0x95704b,width:.9});
  g.circle(x,y+scale,1.2*scale).fill(cream);
};

export function drawChristmasOrnament(g:Graphics,id:string,x:number,y:number):boolean {
  switch(id) {
    case 'christmas_grand_tree': {
      g.ellipse(x,y+5,52,17).fill({color:0x0d251f,alpha:.55});
      g.ellipse(x,y+3,42,13).fill(ice).stroke({color:0xc3d9d0,width:1.4});
      g.ellipse(x-4,y,36,10).fill(snow);
      g.roundRect(x-6,y-22,12,24,3).fill(wood).stroke({color:0x4e3d34,width:1.8});
      const layers=[{w:39,h:39,dy:-13},{w:32,h:38,dy:-30},{w:25,h:35,dy:-47},{w:17,h:33,dy:-63}];
      for (const [i,{w,h,dy}] of layers.entries()) {
        const b=y+dy;
        g.moveTo(x,b-h).quadraticCurveTo(x-w*.6,b-11,x-w,b-4)
          .quadraticCurveTo(x-w*.65,b+5,x-w*.42,b).quadraticCurveTo(x-w*.19,b+12,x+1,b+5)
          .quadraticCurveTo(x+w*.23,b+9,x+w*.43,b+1).quadraticCurveTo(x+w*.74,b+5,x+w,b-2)
          .quadraticCurveTo(x+w*.45,b-12,x,b-h).closePath()
          .fill([0x284e42,0x365f4e,0x346955,0x477b60][i]).stroke({color:ink,width:1.45});
        g.moveTo(x-w*.76,b-4).quadraticCurveTo(x-w*.4,b-8,x-w*.25,b-15)
          .quadraticCurveTo(x-w*.11,b-8,x+w*.11,b-11).stroke({color:tips,width:3.4,alpha:.82,cap:'round'});
        g.moveTo(x-w*.86,b-5).quadraticCurveTo(x-w*.52,b-10,x-w*.36,b-18)
          .moveTo(x+w*.21,b-11).quadraticCurveTo(x+w*.34,b-10,x+w*.52,b-7)
          .stroke({color:snow,width:2.7,alpha:.88,cap:'round'});
        g.moveTo(x-w*.77,b-2).quadraticCurveTo(x,b+13,x+w*.76,b-3)
          .stroke({color:gold,width:1.25,alpha:.86,cap:'round'});
        for (const [j,t] of [-.59,-.26,.06,.38,.63].entries()){
          const cy=b+1-t*t*9+(j%2)*2;
          g.circle(x+w*t,cy,3.5).fill({color:cream,alpha:.17});
          g.circle(x+w*t,cy,1.5).fill([cream,0xe88c82,0xb0e1c2][(i+j)%3]);
        }
        berry(g,x-w*.28,b-10,3);
        g.circle(x+w*.34,b-8,2.4).fill(0xda9869).stroke({color:cream,width:.7});
      }
      g.circle(x,y-96,13).fill({color:cream,alpha:.14});
      spark(g,x,y-97,9);
      gift(g,x-20,y+3,12,10,red,cream);
      gift(g,x+18,y+4,11,8,0x567e76,cream);
      gift(g,x+7,y+8,9,7,0x9e5670,cream);
      return true;
    }
    case 'christmas_snowman':
      g.ellipse(x,y+3,19,7).fill(ice);g.ellipse(x,y,15,5).fill(snow);
      g.ellipse(x,y-7,9,9).fill(snow).stroke({color:ice,width:1.4});
      g.circle(x,y-20,7).fill(0xf8f0df).stroke({color:ice,width:1});
      g.roundRect(x-5,y-31,10,6,1).fill(ink);g.ellipse(x,y-25,8,2).fill(ink);
      g.moveTo(x-7,y-15).quadraticCurveTo(x,y-10,x+7,y-15).stroke({color:red,width:3.1,cap:'round'});
      g.moveTo(x+5,y-13).lineTo(x+9,y-8).stroke({color:red,width:2.5,cap:'round'});
      g.circle(x-2,y-21,.85).fill(ink);g.circle(x+3,y-21,.85).fill(ink);
      g.poly([x,y-19,x+7,y-17,x,y-17]).fill(0xef9f58);
      line(g,x-7,y-9,x-15,y-15,wood);line(g,x+7,y-9,x+14,y-14,wood);
      g.circle(x,y-7,1.1).fill(ink);g.circle(x,y-3,1.1).fill(ink);
      return true;
    case 'christmas_wreath':
      g.ellipse(x,y+3,12,4).fill({color:ink,alpha:.7});
      g.roundRect(x-1.8,y-23,3.6,26,1).fill(wood);
      g.circle(x,y-17,10).stroke({color:ink,width:6});
      for(let i=0;i<14;i++){
        const a=i*Math.PI/7;
        g.ellipse(x+Math.cos(a)*9,y-17+Math.sin(a)*9,3.4,2.55).fill(i%2 ? tips : pine);
        if(i%3===0)berry(g,x+Math.cos(a)*9,y-17+Math.sin(a)*9,1.5);
      }
      g.poly([x,y-8,x-8,y-12,x-7,y-4,x,y-7,x+7,y-4,x+8,y-12]).fill(red);
      g.circle(x,y-8,2.1).fill(gold);
      return true;
    case 'christmas_arch':
      g.ellipse(x,y+4,21,5).fill({color:ink,alpha:.7});
      g.moveTo(x-15,y+1).lineTo(x-15,y-16).quadraticCurveTo(x-15,y-30,x,y-33)
        .quadraticCurveTo(x+15,y-30,x+15,y-16).lineTo(x+15,y+1)
        .stroke({color:wood,width:4.5,cap:'round'});
      g.moveTo(x-15,y-7).lineTo(x-15,y-18).quadraticCurveTo(x-15,y-30,x,y-33)
        .quadraticCurveTo(x+15,y-30,x+15,y-18).lineTo(x+15,y-7)
        .stroke({color:pine,width:6.4,cap:'round'});
      for(const [a,b] of [[-15,-9],[-15,-17],[-12,-24],[-6,-29],[0,-32],[7,-29],[12,-23],[15,-16],[15,-8]]){
        g.ellipse(x+a,y+b,3.4,2.2).fill(tips);berry(g,x+a-.9,y+b,1.15);
      }
      line(g,x,y-30,x,y-23,gold);
      bell(g,x-3,y-18,.8);bell(g,x+4,y-19,.7);
      for(const a of [-15,15])g.ellipse(x+a,y+2,5.5,2).fill(snow);
      return true;
    case 'christmas_nutcracker':
      g.ellipse(x,y+3,12,4).fill(wood).stroke({color:gold,width:.8});
      for(const a of [-3,3])g.roundRect(x+a-2,y-7,4,9,1).fill(ink);
      g.roundRect(x-6,y-19,12,13,1).fill(red).stroke({color:darkRed,width:1});
      for(const a of [-7.5,7.5]){
        g.roundRect(x+a-1.8,y-18,3.6,10,1).fill(red);
        g.ellipse(x+a,y-18,2.6,1.3).fill(gold);
      }
      g.roundRect(x-5,y-28,10,10,2).fill(0xeac1a0);
      g.roundRect(x-6,y-36,12,8,2).fill(ink);line(g,x-5,y-29,x+5,y-29,gold,1.8);
      g.poly([x-4,y-21,x,y-23,x+4,y-21,x+2,y-20,x,y-20,x-2,y-20]).fill(darkRed);
      for(const a of [-2.3,2.3])g.circle(x+a,y-24,.85).fill(ink);
      for(const b of [-15,-12,-9])line(g,x-3,y+b,x+3,y+b,gold,1.1);
      return true;
    case 'christmas_candy':
      g.ellipse(x,y+1,18,7).fill(ice); g.ellipse(x-3,y-1,14,5).fill(snow);
      for(const [a,b,s] of [[-8,1,1],[5,-2,.8]]){
        const u=x+a,v=y+b;
        g.moveTo(u,v).lineTo(u,v-15*s).quadraticCurveTo(u,v-22*s,u+5*s,v-22*s)
          .quadraticCurveTo(u+11*s,v-22*s,u+11*s,v-16*s).stroke({color:snow,width:4.8*s,cap:'round'});
        for(const dy of [2,8,14])line(g,u-1.6*s,v-dy*s,u+1.6*s,v-(dy+2)*s,red,2*s);
        line(g,u+4*s,v-23.5*s,u+5*s,v-20.2*s,red,1.9*s);
        line(g,u+8.8*s,v-20*s,u+11.4*s,v-21*s,red,1.6*s);
      }
      return true;
    case 'christmas_gingerbread':
      g.ellipse(x,y+5,22,8).fill(ice);g.ellipse(x-1,y+3,17,5).fill(snow);
      g.poly([x-14,y-14,x,y-22,x+13,y-14,x+13,y+3,x-14,y+3]).fill(0xac7652).stroke({color:wood,width:1.3});
      g.poly([x+13,y-14,x+22,y-19,x+22,y-3,x+13,y+3]).fill(0x79513b);
      g.poly([x-17,y-14,x,y-32,x+9,y-36,x+24,y-19,x+15,y-13,x,y-27]).fill(0xd69778).stroke({color:wood,width:1.2});
      line(g,x-17,y-14,x,y-29,snow,2.2);line(g,x,y-29,x+15,y-13,snow,2.2);line(g,x+15,y-13,x+24,y-19,snow,1.8);
      g.roundRect(x-3.8,y-8,7.6,11,3).fill(wood).stroke({color:snow,width:1});
      for(const a of [-8,8])g.circle(x+a,y-9,2.4).fill(cream).stroke({color:snow,width:.9});
      for(const [a,b,c] of [[-9,-22,red],[-3,-27,gold],[5,-26,red],[10,-20,tips],[17,-24,cream]]){
        g.circle(x+a,y+b,1.6).fill(c);
      }
      return true;
    case 'christmas_gifts':
      g.ellipse(x,y+2,20,5).fill({color:ink,alpha:.75});
      gift(g,x+5,y-3,14,12,0x5a8475,cream);
      gift(g,x-8,y+2,13,11,red,gold);
      gift(g,x+8,y+5,11,8,0x9b5b78,cream);
      return true;
    case 'christmas_sleigh':
      g.ellipse(x,y+4,24,7).fill(ice);g.ellipse(x-3,y+2,16,4).fill(snow);
      g.moveTo(x-19,y+3).quadraticCurveTo(x-6,y+5,x+2,y+1).stroke({color:gold,width:2,cap:'round'});
      g.moveTo(x-19,y-7).quadraticCurveTo(x-17,y+1,x-10,y+1).lineTo(x-3,y)
        .quadraticCurveTo(x+1,y-3,x+2,y-7).lineTo(x-5,y-4).lineTo(x-13,y-4).lineTo(x-17,y-9)
        .closePath().fill(red).stroke({color:cream,width:1});
      gift(g,x-12,y-5,7,7,0x738c65,cream);
      g.moveTo(x,y-6).quadraticCurveTo(x+7,y-2,x+13,y-9).stroke({color:gold,width:1});
      g.ellipse(x+13,y-8,6,3.1).fill(tan);g.ellipse(x+19,y-12,3.4,2.6).fill(tan);
      line(g,x+10,y-6,x+7,y-1,wood);line(g,x+15,y-6,x+18,y-2,wood);
      g.moveTo(x+17,y-14).lineTo(x+15,y-19).lineTo(x+13,y-21)
        .moveTo(x+16,y-17).lineTo(x+19,y-21).stroke({color:wood,width:1.3,cap:'round'});
      g.circle(x+17,y-11,1).fill(red);
      g.circle(x+22.5,y-12,1.1).fill(darkRed);
      return true;
    case 'christmas_candle':
      g.ellipse(x,y+2,16,5).fill({color:gold,alpha:.23});
      g.ellipse(x,y+1,12,3).fill(wood).stroke({color:gold,width:1});
      g.circle(x,y-17,14).fill({color:cream,alpha:.14});
      g.roundRect(x-4,y-15,8,15,1.5).fill(0xd7a17a);
      g.roundRect(x-4,y-16,8,4,1.6).fill(0xf4dbab);
      g.moveTo(x,y-27).quadraticCurveTo(x+7,y-18,x,y-17)
        .quadraticCurveTo(x-6,y-18,x,y-27).fill(cream);
      for (const a of [-9,8]) {g.ellipse(x+a,y-1,5,2.5).fill(tips);berry(g,x+a,y-2,1.8);}
      return true;
    case 'christmas_mailbox':
      g.ellipse(x,y+4,15,5).fill(ice);g.ellipse(x-2,y+2,11,3).fill(snow);
      g.roundRect(x-1.5,y-14,3,16,1).fill(wood);
      g.roundRect(x-10,y-23,21,12,4).fill(red).stroke({color:darkRed,width:1.15});
      g.roundRect(x-10,y-24,21,3,1.6).fill(snow);
      g.roundRect(x+3,y-21,9,10,2).fill(darkRed).stroke({color:gold,width:.9});
      g.rect(x+5,y-17,5,1.25).fill(cream);line(g,x-5,y-17,x-5,y-29,gold);
      g.poly([x-5,y-29,x+2,y-27,x-5,y-24]).fill(0xe7ae6a);
      return true;
    default:return false;
  }
}

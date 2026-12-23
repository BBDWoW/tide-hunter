import { crystals } from '../data/origin';

import { jellyState, stepJelly, type JellyInput, type JellyState } from './origin-motion';
import type { SpriteArt } from './art';

type C = CanvasRenderingContext2D;
type Sphere = { x:number; y:number; w:number; h?:number };
const tau = 2 * Math.PI;

const springs=new WeakMap<JellyInput,JellyState>();
export function originBounds(rect:Sphere) {
  return {x:rect.x, y:rect.y+(rect.h??rect.w)-rect.w, w:rect.w, h:rect.w};
}

// 同一份繪製流程用於戰鬥、融合與分離。僅本體受力，折射與表面光跟著膠體移動。
export function drawJelly(c:C, rect:Sphere, m:JellyInput, t:number, dt:number,
  awake:boolean, frame:number, art:(key:string)=>SpriteArt|undefined, reduced:boolean) {
  const suffix=awake?'_awake':'';
  const body=art('origin_body'+suffix), guard=art('origin_guard'+suffix);
  if(!body||!guard)return false;
  let state=springs.get(m);
  if(!state){state=jellyState();springs.set(m,state);}
  const motion=reduced?{height:1,width:1,lean:0}:stepJelly(state,m,dt,t);
  const {x,y,w}=rect;
  const draw=(sheet:SpriteArt)=>{
    c.save();
    if(m.flip){c.translate(2*x+w,0);c.scale(-1,1);}
    c.drawImage(sheet.img,(frame%sheet.frames)*sheet.size,0,sheet.size,sheet.size,x,y,w,w);
    c.restore();
  };
  c.save();c.imageSmoothingEnabled=false;
  // 神影從身後展開，底部留給本體回彈。橫幅依場地邊界收斂。
  const cx=x+w/2, foot=y+w*.87;
  const spread=(awake?1.34:1.26)+(reduced?0:.018*Math.sin(t*2));
  const matrix=c.getTransform();
  const center=matrix.a*cx+matrix.e;
  const room=2*Math.min(center,c.canvas.width-center)/Math.max(1,Math.abs(matrix.a)*w);
  const wide=Math.min(spread,Math.max(1,room));
  const tall=Math.min(spread,Math.max(1,(foot+matrix.f/matrix.d)/(w*.87)));
  c.save();
  c.translate(cx,foot);
  c.scale(wide,tall);
  c.translate(-cx,-foot);
  light(c,cx,y+w*.36,w*.56,awake?'#861959':'#301061',.64);
  draw(guard);
  c.translate(x,y);c.scale(w/128,w/128);
  const opacity=c.globalAlpha;
  for(const sign of [-1,1]){
    c.globalAlpha=opacity;
    const tint=awake?'#ff5098':'#b987ff';
    light(c,64+sign*18,28,12,tint,.25+.12*Math.sin(t*3));
    for(let i=0;i<12;i++){
      const age=(i*.618+t*.36)%1;
      c.globalAlpha=opacity*Math.sin(Math.PI*age);
      c.fillStyle=i%3?tint:'#ffdb89';
      c.fillRect(Math.round(64+sign*(51+9*Math.sin(6*age+i))),Math.round(78-70*age),1,2);
    }
  }
  c.restore();
  c.save();
  c.translate(x+w/2,y+118*w/128);
  c.scale(w/128,w/128);
  for(let i=0;i<3;i++){
    c.strokeStyle=i===1?'#fff9ce':'#ffcf6ac9';
    c.lineWidth=1;c.beginPath();
    c.ellipse(0,0,36+i*6,5+i*2,0,0,Math.PI);
    c.stroke();
  }
  c.restore();
  const px=x+w/2,py=y+118*w/128;
  c.translate(px,py);
  c.transform(motion.width,0,-motion.lean,motion.height,0,0);
  c.translate(-px,-py);
  glassLayer(c,rect,t,false,awake);
  draw(body);
  glassLayer(c,rect,t,true,awake);
  c.restore();
  return true;
}

function light(c:C,x:number,y:number,r:number,color:string,strength:number) {
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.save();c.globalAlpha*=strength;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}

function shine(c:C,x:number,y:number,r:number,color:string) {
  const a=Math.round(x),b=Math.round(y),s=Math.round(r);
  c.fillStyle=color;c.fillRect(a-s,b,2*s+1,1);c.fillRect(a,b-s,1,2*s+1);
  c.fillStyle='#fff';c.fillRect(a-1,b-1,3,3);
}

let lens: HTMLCanvasElement | undefined;
// 先擷取目前海景與後層光效，依球面法線將中心放大、邊緣壓縮。
// 每幀只取一次小區域，不讀回像素，也不取樣角色或前景介面。
function refract(c:C,t:number) {
  const m=c.getTransform();
  if(m.a<=0||m.d<=0||m.b)return;
  if(!lens){lens=document.createElement('canvas');lens.width=lens.height=96;}
  const b=lens.getContext('2d')!;
  b.imageSmoothingEnabled=false;
  b.clearRect(0,0,96,96);
  b.save();
  b.translate(48,48);
  const inv=m.inverse();
  b.transform(inv.a,inv.b,inv.c,inv.d,inv.e,inv.f);
  b.drawImage(c.canvas,0,0);
  b.restore();
  for(let y=-36;y<36;y+=2){
    const h=(y+1)/36;
    const x=Math.round((43+h*4)*(h<0?Math.sqrt(1-h*h):Math.pow(1-h**3.6,1/2.6)));
    const k=.65+.31*h*h;
    const sy=48+(y+1)*k+1.3*Math.sin(t*1.7+3*h);
    c.drawImage(lens,48-x*k,sy-1,x*k*2,2*k+1.2*h*h,-x,y,x*2,2);
  }
}

export function glassLayer(c:C,rect:Sphere,t:number,front:boolean,awake=false,alpha=1) {
  if(alpha<=0)return;
  c.save();c.globalAlpha*=alpha;c.imageSmoothingEnabled=false;
  c.translate(rect.x+rect.w/2,rect.y+rect.w*81/128);
  c.scale(rect.w/128,rect.w/128);
  const pulse=.5+.5*Math.sin(t*3.6);
  const cold=awake?'#bb7cff':'#49ebff',hot=awake?'#ff579d':'#ffbf4e';
  if(!front){
    light(c,0,0,65,cold,.39);
    // 後層光帶穿過玻璃，折射後的光斑會沿內壁聚集。
    for(let i=0;i<3;i++){
      const a=t*.98+i*tau/3;
      light(c,32*Math.cos(a),32*Math.sin(a),18,i===0?hot:cold,.7);
    }
    c.save();
    c.globalAlpha*=.64;
    for(let j=0;j<2;j++){
      c.strokeStyle=j?hot:cold;
      c.lineWidth=.85;
      c.beginPath();
      c.ellipse(0,0,51,18+4*Math.sin(t+j),.46*Math.cos(t*.82+j*Math.PI),0,tau);
      c.stroke();
    }
    c.restore();
    refract(c,t);
  }else{
    c.globalCompositeOperation='lighter';
    light(c,0,14,14+pulse*7,hot,.19+pulse*.24);
    for(let i=0;i<48;i++){
      const phase=i*2.39996+t*(i%2?.94:-.72);
      const r=7+((i*17+t*8)%27),u=Math.cos(phase)*r,v=Math.sin(phase)*r*.37;
      const x=.94*u+.34*v,y=13-.34*u+.94*v;
      const z=.5+.5*Math.sin(i*19+t*4);
      if(z>.96)shine(c,x,y,2,i%3?cold:hot);
      else{c.fillStyle=i%3?cold:hot;c.fillRect(Math.round(x),Math.round(y),1,1);}
    }
    // 兩側高光沿圓弧反向移動，亮度峰值錯開。
    for(let i=0;i<2;i++){
      const a=i*Math.PI-2.32+.42*Math.sin(t*1.3+i);
      const x=Math.cos(a)*41,y=Math.sin(a)*32;
      light(c,x,y,10,cold,.74);
      shine(c,x,y,3+3*(i?pulse:1-pulse),'#d3fcff');
      for(let j=-10;j<11;j++){
        const b=a+j*.024;
        c.fillStyle=Math.abs(j)<6?'#fff':'#8edcff';
        c.fillRect(Math.round(Math.cos(b)*42),Math.round(Math.sin(b)*33),1,1);
      }
    }
    for(let j=0;j<3;j++){
      const a=t*.7+j*2.09;
      light(c,25*Math.cos(a),39+Math.sin(a)*3,8,cold,.45);
    }
  }
  c.restore();
}

export function prism(c:C,x:number,y:number,id:string,angle:number,size:number,lit:boolean){
  const color=crystals[id].color;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  light(c,0,0,lit?19:12,color,lit?1:.7);
  const facet=(fill:string,...p:number[])=>{
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  };
  facet('#1b1546',0,-9,6,0,0,9,-6,0);
  facet(color,0,-8,5,0,0,8,-5,0);
  facet('#f6ffff',0,-8,1,1,-5,0);
  facet('#36206899',5,0,1,1,0,8);
  if(lit)shine(c,0,0,7,'#fff7bb');
  c.restore();
}

export function orbitCrystals(c:C,rect:Sphere,t:number,ids:string[],spark?:{key:string;until:number}){
  c.save();c.translate(rect.x+rect.w/2,rect.y+rect.w*81/128);c.scale(rect.w/128,rect.w/128);
  ids.forEach((id,j)=>{
    const a=j*Math.PI/2+t*.6+.4;
    const lit=!!spark&&spark.until>performance.now()&&(spark.key===id||spark.key===crystals[id].mark);
    const x=52*Math.cos(a),y=44*Math.sin(a);
    prism(c,x,y,id,.3*Math.sin(a),lit?1.38:.85,lit);
  });
  c.restore();
}

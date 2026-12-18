import type { Sea } from '../data/hidden';
type C = CanvasRenderingContext2D;
const ink={
 ruins:['#031d32','#085264','#39c4b3','#ffe5a3'],
 sky:['#746bbd','#eea9b9','#ffeecf','#fffdea'],
 bones:['#241b31','#794052','#cd8460','#ffe5ae'],
 dark:['#03071b','#101443','#513676','#ff7584'],
 time:['#160f42','#403376','#d38c64','#fff3a8']
};
// 以水平像素帶畫出各自的天際線，戰鬥和探索使用同一片海。
// 快取一張原生像素背景。水面倒影在離屏畫布完成，避免反覆讀回整張戰鬥畫面。
let cache:{canvas:HTMLCanvasElement;key:string}|undefined;
export function hiddenSea(c:C,id:Sea,t:number,b:number){
  const key=id+':'+b+':'+Math.floor(t*15);
  if(cache?.key!==key){
    const canvas=cache?.canvas??document.createElement('canvas');
    if(canvas.width!==256+2*b || canvas.height!==144){canvas.width=256+2*b;canvas.height=144}
    const context=canvas.getContext('2d',{willReadFrequently:true})!;
    context.setTransform(1,0,0,1,b,0);
    context.imageSmoothingEnabled=false;
    paintHidden(context,id,t,b);
    cache={canvas,key};
  }
  c.drawImage(cache.canvas,-b,0);
}
function paintHidden(c:C,id:Sea,t:number,b:number){
  const [deep,mid,lit,hot]=ink[id];
  const box=(x:number,y:number,w:number,h:number,col:string)=>{
    c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  };
  c.save();
  const g=c.createLinearGradient(0,0,0,144);
  g.addColorStop(0,deep);g.addColorStop(.43,mid);g.addColorStop(.48,id==='dark'?mid:lit);
  g.addColorStop(.49,mid);g.addColorStop(.92,deep);
  c.fillStyle=g;c.fillRect(-b,0,256+2*b,144);
  const glow=(x:number,y:number,r:number,color:string)=>{
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color+'99');light.addColorStop(1,color+'00');
    c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
  };
  const rnd=(n:number)=>Math.abs(Math.sin(n*78.233+3)*43758.54)%1;
  glow(128,40,70,id==='dark'?lit:hot);
  if(id==='sky'||id==='bones'||id==='ruins'){
    const sx=id==='ruins'?152:112;
    glow(sx,30,42,hot);
    for(let i=-13;i<=13;i++){
      const w=Math.round(Math.sqrt(169-i*i));
      box(sx-w,30+i,w*2,1,i>7?lit:hot);
    }
    for(let k=0;k<3;k++)for(let j=0;j<33;j++){
      const x=rnd(j+76*k)*(300+2*b)-b-25,y=32+k*12+rnd(j+51)*14;
      c.globalAlpha=.23+k*.14;
      for(let n=0;n<5;n++){
        const w=6+rnd(j+n)*14;
        box(x-w+n*3,y-3*n,2*w,4,id==='sky'?hot:mid);
      }
    }
  }
  for(let i=0;i<88;i++){
    c.globalAlpha=.45+.35*Math.sin(i+t*1.5);
    box(rnd(i)*(256+2*b)-b,rnd(i+98)*67,1,1,hot);
  }
  c.globalAlpha=1;
  if(id==='time'||id==='dark'){
    const eye=id==='dark';
    for(let y=-30;y<=30;y++){
      const w=Math.sqrt(900-y*y);
      if(eye && Math.abs(y)>13)continue;
      const r=eye?42-2.7*Math.abs(y):w;
      box(128-r,36+y,2*r,1,eye?lit:mid);
      if(eye)box(128-r*.65,36+y,1.3*r,1,deep);
    }
    if(eye){
      for(let y=-10;y<=10;y++)box(128-(10-Math.abs(y))*.45,36+y,1+(10-Math.abs(y))*.9,1,hot);
    }else{
      for(let i=0;i<180;i++){
        const a=i*Math.PI/90;
        for(const r of [26,31,34]) box(128+Math.sin(a)*r,36+Math.cos(a)*r,1,1,r===31?hot:lit);
        if(i%15===0)box(127+Math.sin(a)*23,35+Math.cos(a)*23,2,3,hot);
      }
      for(const [a,n] of [[t*.45,20],[t*.09+2,14]]) for(let j=0;j<n;j++)box(128+Math.sin(a)*j,36-Math.cos(a)*j,2,2,hot);
    }
  }
  for(let i=-Math.ceil(b/27);i<11+b/27;i++){
    const x=i*27+rnd(i)*6,h=14+Math.floor(rnd(i+34)*35);
    if(id==='ruins'){
      const w=i%3===0?21:13;
      box(x,70-h,w,h,deep);box(x+w-3,70-h,3,h,mid);
      for(let j=0;j<4;j++){
        box(x-2+j,68-h-j*2,w+4-2*j,2,j===0?lit:deep);
        if(j%2===0)box(x+j*3,70-h,1,h,mid);
      }
      for(let j=0;j<w-4;j+=5){
        box(x+2+j,73-h,2,6,lit);box(x+2+j,74-h,1,4,hot);
        if(h>24)box(x+2+j,85-h,2,5,mid);
      }
      if(i%3===0){
        for(let j=0;j<9;j++)box(x+2+j,62-h-j,17-j*2,1,j%3?deep:mid);
        box(x+10,48-h,1,9,hot);
      }
      for(let j=0;j<7;j++)box(x+2*j,70,1,rnd(i+j)*h*.64,deep);
      glow(x+6,76-h,8,lit);
    }else if(id==='bones'){
      const dir=i<4?1:-1, height=21+Math.abs(i-4)*6;
      for(let y=0;y<height;y++){
        const dx=dir*y*y*.009, w=13*(1-y/height)**.6;
        box(x+dx,69-y,w,1,mid);box(x+dx,69-y,w*.72,1,lit);
        box(x+dx+1,69-y,w*.2,1,hot);
        if((i*4+y)%13===0)box(x+dx,69-y,w*.44,1,mid);
      }
      box(x-4,65,18,5,deep);box(x-1,62,11,4,deep);
      glow(x+6,58,9,'#8dffdb');box(x+5,56,2,4,'#acfff1');
    }else if(id==='sky'){
      if(i%3===1)continue;
      const y=66-h+3*Math.sin(t*.6+i);
      for(let j=0;j<14;j++){
        const w=(14-j)*(.65+rnd(i+j)*.45);
        box(x+10-w,y+j,w*2,1,j<2?lit:deep);box(x+10,y+j,w,1,j<2?hot:mid);
      }
      for(let j=0;j<9;j++){
        const r=3+rnd(j+i)*6;
        box(x+j*3-3,y-r,r,r,lit);box(x+j*3-3,y-r,r,2,hot);
      }
      if(i%2===0)for(let j=0;j<70-y;j++)box(x+17,y+j,2,1,(j+Math.floor(t*14))%7?lit:hot);
    }else if(id==='dark'){
      for(let j=0;j<h*.7;j++){
        const shift=3*Math.sin(j*.2+i);
        box(x+shift,70-j,18-j*23/h,1,deep);
        if(j%5===1) box(x+shift,70-j,1,1,lit);
      }
    }
  }
  // 打碎的倒影，逐帶取樣水面以上的剪影。
  const scale=c.getTransform().a;
  c.globalAlpha=.26;
  for(let j=0;j<43;j+=2){
    const dx=Math.round(Math.sin(j*3+t*2)*(1+j*.12));
    c.drawImage(c.canvas,0,(68-j)*scale,c.canvas.width,scale*2,dx-b,71+j,256+2*b,1);
  }
  for(let i=0;i<230;i++){
    const x=(i*71)%(256+2*b)-b,y=71+i*29%73;
    c.globalAlpha=.18+.13*Math.sin(t*2+i);
    box(x+4*Math.sin(t+i),y,3+i%14,1,Math.abs(x-128)<(y-60)*.55?hot:lit);
  }
  c.restore();
}

export function leviathan(c:C,t:number){
  if(t>6.1)return;
  const x=t<4 ? 340-75*t : 40-22*(t-4);
  c.save();c.globalAlpha=.8;c.fillStyle='#061433';
  for(let i=-88;i<=90;i++){
    const w=Math.max(0,1-((i+14)/74)**2);
    const r=Math.max(2,Math.sqrt(w)*18,i>67?(i-67)*.9:0);
    const y=102+Math.sin(i*.04+t*3)*Math.max(1,i*.08);
    c.fillRect(Math.round(x+i),Math.round(y-r),1,Math.round(2*r));
    if(i>-31 && i<12)c.fillRect(Math.round(x+i),Math.round(y-r-16*(1-Math.abs(i+10)/22)),1,22);
    if(i>-28 && i<15)c.fillRect(Math.round(x+i),Math.round(y+8),1,Math.round(8+18*(1-Math.abs(i+6)/22)));
  }
  c.fillStyle='#99ffe2';c.fillRect(Math.round(x-59),99,5,2);
  for(let j=0;j<32;j++){
    c.globalAlpha=.16+j%5*.09;
    c.fillRect(Math.round(x+j*7-60),85+j*13%37,3+j%10,1);
  }
  c.restore();
}

// 只附在異變霸主身後，跟著實際戰鬥座標移動。
export function variantAura(c:C,kind:import('../data/hidden').Mutation,r:import('./vfx').Rect,t:number,alpha:number){
  const color={rage:'#ff6128',crystal:'#80faff',drain:'#c078ff',ancient:'#ffcc62',twin:'#71ffdb'}[kind];
  c.save();c.translate(Math.round(r.x+r.w/2),Math.round(r.y+(r.h??r.w)/2));
  c.globalAlpha=.54*alpha;
  const light=c.createRadialGradient(0,0,0,0,0,r.w*.66);
  light.addColorStop(0,color);light.addColorStop(.7,color+'aa');light.addColorStop(1,color+'00');
  c.fillStyle=light;c.fillRect(-r.w,-r.w,r.w*2,r.w*2);
  c.globalAlpha=.9*alpha;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6+t*.35, p=(i*.61+t*.6)%1;
    const rad=r.w*(kind==='drain' ? .66-p*.35 : .48);
    const x=Math.round(Math.sin(a)*rad),y=Math.round(Math.cos(a)*rad*.83);
    c.fillStyle=color;
    if(kind==='crystal'){
      for(let j=-5;j<=5;j++){const w=Math.ceil((6-Math.abs(j))/2);c.fillRect(x-w,y+j,w*2,1)}
      c.fillStyle='#efffff';c.fillRect(x-1,y-3,1,5);
    } else if(kind==='rage'){
      c.fillRect(x,y-Math.round(p*11),2,5);c.fillStyle='#ffe583';c.fillRect(x,y-Math.round(p*11),1,3);
    } else if(kind==='ancient'){
      c.fillRect(x-2,y-2,5,1);c.fillRect(x-2,y-1,1,4);c.fillRect(x+1,y,1,3);
    } else {
      c.fillRect(x,y,2,2);c.fillStyle='#fff';c.fillRect(x+1,y+1,1,1);
      if(kind==='twin')c.fillRect(x+3,y-2,2,2);
    }
  }
  c.restore();
}

import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { ease, mix, rise, shade, type UltPoint as P } from './ultimate-fx-shared';
import type { Paint } from './ultimate-tides';

type C = CanvasRenderingContext2D;
const pi=Math.PI, gold='#ffd45d', pink='#ff80bf', jade='#62ffb8', purple='#b978ff';
export const pulse=(age:number,peak:number,end:number)=>rise(age,peak)*rise(end-age,end-peak);

export function facets(c:C,color:string,...xy:number[]) {
  c.beginPath();
  for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);
  c.fillStyle=color;c.fill();
}

export function petal(c:C,p:P,a:number,length:number,width:number,color:string,light:string){
  c.save();c.translate(p.x,p.y);c.rotate(a);c.scale(length,width);
  facets(c,color,0,0,.46,-.85,.83,-1,1,-.4,.86,.5,.52,.8);
  facets(c,light,0,0,.46,-.85,.83,-1,1,-.4,.68,-.28);
  c.restore();
}

export function burst(c:C,p:P,age:number,color:string,span:number){
  if(age<0||age>=17)return;
  const u=age/17;
  c.save();c.globalAlpha*=rise(17-age,9);
  glow(c,p,span,color,rise(7-age,7)*.82);
  for(let i=0;i<42;i++){
    const a=i*2.4,r=span*(.42+i%7*.12)*Math.sqrt(u);
    const q={x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)*.7+span*u*(u-.85)};
    if(i%4===0)flash(c,q.x,q.y,2.7*(1-u),color);
    else shard(c,q,a+u,(2+i%9)*(1-u),1+i%3*.4,color);
  }
  c.restore();
}

const maw:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,13)*rise(45-f,12);
  const p=mix(v.source,v.target,ease(rise(f-8,15)));
  if(back){
    shade(c,v,'#100926',k*.89);
    glow(c,p,72,purple,k*.65);
    // 暗流向咬合點聚攏。越接近中心，碎片越小。
    for(let i=0;i<70;i++){
      const t=(i*13+f*3)%59/59,a=i*2.4+t*1.3,r=(1-t)*88;
      shard(c,{x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)*.67},a+pi-.6,k*(1-t)*10,1,i%3?purple:'#4f88ff');
    }
    if(v.hits)burst(c,v.target,age,purple,74);
    return;
  }
  if(!v.hits||age < -11 || age>13)return;
  const bite=rise(age+11,7)*rise(14-age,10);
  const gap=8+21*(1-ease(rise(age+5,5)))+rise(age,9)*15;
  c.globalAlpha*=bite;
  for(const sign of [-1,1]){
    c.save();c.translate(p.x,p.y);c.scale(v.dir* bite,sign);
    // 龍顎外緣、稜面和朝內的長短獠牙。
    facets(c,'#381460',-50,3,-35,gap+4,-9,gap+13,20,gap+11,47,gap-5,26,gap-2,-9,gap-1);
    facets(c,'#8655da',-44,7,-12,gap+12,23,gap+10,47,gap-5,17,gap+5,-16,gap+6);
    facets(c,'#f3bcff',-14,gap+12,22,gap+10,45,gap-4,21,gap+8);
    for(let i=-3;i<=3;i++){
      const x=i*9,y=gap-2-Math.abs(i);
      const h=i===2?19:7+(i+3)%3*3;
      facets(c,'#bb8df5',x-4,y+4,x+4,y+4,x-3,y-h);
      facets(c,'#fff7fd',x+1,y+4,x+4,y+4,x-3,y-h);
    }
    c.restore();
  }
};

function butterfly(c:C,p:P,size:number,phase:number){
  c.save();c.translate(p.x,p.y);
  c.scale(size*(.65+.35*Math.cos(phase)),size);
  for(const sign of [-1,1]){
    c.save();c.scale(sign,1);
    facets(c,'#67256a',0,0,3,-5,8,-7,9,-3,6,1,7,4,4,6,0,2);
    facets(c,pink,1,0,4,-4,8,-6,7,-2,4,0,6,4,3,4);
    facets(c,'#fff4d9',3,-2,7,-5,6,-3);
    c.restore();
  }
  c.fillStyle=gold;c.fillRect(-.65,-2,1.3,5);c.restore();
}

const dance:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,10)*rise(47-f,12);
  const t=ease(rise(f-10,13)),center=mix(v.source,v.target,t);
  if(back){
    shade(c,v,'#40144e',k*.54);
    glow(c,center,54,pink,k*.82);
    if(v.hits)burst(c,v.target,age,pink,58);
  }
  c.globalAlpha*=k;
  for(let i=0;i<56;i++){
    const a=i*2.4+f*.17;
    if((Math.sin(a)<0)!==back)continue;
    const u=ease(rise(f-8-i%9,hit-8-i%9));
    const p=mix(v.source,v.target,u);
    const r=(14+i%6*5)*(1-.66*pulse(age+4,4,14));
    p.x+=Math.cos(a)*r;p.y+=Math.sin(a)*r*.68+Math.max(0,age)*1.4-8;
    petal(c,p,a+1,3+i%6,1+i%3,i%3?pink:'#c054f2','#ffe2e4');
  }
  if(!back){
    for(let i=0;i<5;i++){
      const a=f*.2+i*pi*.4;
      butterfly(c,{x:center.x+Math.cos(a)*32,y:center.y+Math.sin(a)*21},.9,f*.97+i);
    }
  }
};

// 每簇葉片用固定種子，避免移動時像素逐格跳動。
export const grain=(n:number)=>{
  const a=Math.sin(n*12.9898+78.233)*43758.5453;
  return a-Math.floor(a);
};
const leaves:HTMLCanvasElement[]=[];
function leafCluster(j:number){
  if(leaves[j])return leaves[j];
  const tile=document.createElement('canvas');
  tile.width=54;tile.height=36;
  const c=tile.getContext('2d')!;
  c.translate(27,18);
  const colors=['#104849','#106356','#298759','#56b952','#a5df54','#ffef8a'];
    for(let n=0;n<15;n++){
      const seed=100*j+n,px=grain(seed)*27-14,py=(7-n)*.91+grain(seed+43)*5;
      const w=5+grain(seed+65)*6;
      for(let row=0;row<5;row++){
        const width=w*[.48,.8,1,.89,.52][row];
        c.fillStyle=colors[Math.min(4,Math.floor(n/6)+Math.floor(row/2))];
        c.fillRect(Math.round(px-width),Math.round(py-row*2),Math.ceil(width*2),2);
      }
      for(let m=0;m<6;m++){
        c.fillStyle=colors[2+Math.floor(grain(seed*3+m)*3)+(n>9?1:0)];
        c.fillRect(Math.floor(px+(grain(seed*9+m)-.5)*w*2),Math.floor(py-grain(seed*13+m)*9),3,1.6);
      }
    }
  leaves[j]=tile;
  return tile;
}
function crown(c:C,x:number,y:number,f:number){
  const branches=[[-54,19],[-32,14],[-42,3],[-17,0],[4,-5],[24,1],[45,7],[56,21],[29,18],[6,12]];
  for(const [dx,dy] of branches){
    const end=x+dx;
    facets(c,'#493545',x-7,y+47,x+dx*.62,y+dy+20,end,y+dy,x+dx*.66,y+dy+26,x+6,y+51);
    facets(c,'#b6783d',x,y+46,x+dx*.62,y+dy+20,end,y+dy,x+dx*.6,y+dy+23);
  }
  for(const [j,[dx,dy]] of branches.entries()){
    const size=ease(rise(f-4-Math.abs(dx)/7,7));
    if(!size)continue;
    c.save();c.translate(x+dx+Math.sin(f*.16+j)*1.5,y+dy);c.scale(size,size);
    c.imageSmoothingEnabled=false;
    c.drawImage(leafCluster(j),-27,-18);
    if(j%2===0){
      const drop=8+grain(j)*9;
      c.fillStyle='#ffe88d';c.fillRect(0,5,1,drop);
      glow(c,{x:0,y:5+drop},10,gold,.65);
      flash(c,0,5+drop,2.5+Math.sin(f*.28+j),gold);
    }
    c.restore();
  }
}

const tree:Paint=(c,f,v,back,[hit],cue)=>{
  const age=f-hit,k=rise(f,12)*rise(47-f,10);
  const x=v.origin.x+v.dir*24,y=v.origin.y;
  if(back){
    shade(c,v,'#083432',k*.68);
    const top=y-Math.min(75,y-31)*ease(rise(f,16));
    glow(c,{x,y:top},77,jade,k*.66);
    c.save();c.globalAlpha*=k;
    facets(c,'#564138',x-23,y,x-8,y-20,x-5,top,x+8,top,x+9,y-18,x+24,y);
    facets(c,'#ba9853',x-8,y,x+1,top,x+6,top,x+2,y-20,x+10,y);
    crown(c,x,top,f);
    c.restore();
    if(v.hits)burst(c,v.target,age,jade,56);
  }else if(v.hits){
    for(let i=0;i<35;i++){
      const t=rise(f-12-i%7,hit-12-i%7), a=i*2.4+f*.19;
      const p=mix({x,y:y-63},v.target,t);
      p.x+=Math.cos(a)*(9+i%7*3);p.y+=Math.sin(a)*(10+i%5*4);
      const size=rise(f-12,6)*rise(8-age,7);
      if(size)petal(c,p,a,10*size,3*size,'#34d983','#efffa2');
    }
  }
  if(!v.cue || back || f<cue-8)return;
  const heal=pulse(f-cue+8,8,21);
  glow(c,v.origin,53,jade,heal*.68);
  for(let i=0;i<18;i++){
    const px=v.origin.x+Math.sin(i*3.8)*37,py=y-(i*13+(f-cue+8)*3)%63;
    c.fillStyle=i%2?'#beff95':'#fffbc8';
    c.fillRect(px-heal*3,py-1,6*heal,2);c.fillRect(px-1,py-heal*3,2,6*heal);
  }
};

function sun(c:C,p:P,r:number,phase:number){
  for(let i=0;i<16;i++){
    const a=phase+i*pi/8;
    petal(c,p,a,r*(i%2?1.3:1.72),r*.22,'#ff621c',gold);
  }
  for(const [i,color] of ['#ff8a1e','#ffdb50','#fff9ca'].entries()){
    c.fillStyle=color;c.beginPath();c.arc(p.x,p.y,r*(.96-i*.17),0,2*pi);c.fill();
  }
}

const corona:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,11)*rise(46-f,14);
  const t=ease(rise(age+9,9));
  const p=mix({x:v.source.x+v.dir*19,y:v.source.y-10},v.target,t);
  p.y=Math.max(v.stage.y+27,p.y-16*Math.sin(pi*t));
  if(back){
    shade(c,v,'#541532',k*.67);
    glow(c,p,96,'#ff6920',k*.87);
    if(v.hits)burst(c,v.target,age,gold,80);
    for(let i=0;i<54;i++){
      const a=i*2.4+f*.03,r=20+(i*13+f*2)%70;
      shard(c,{x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)*.75},a,k*(3+i%8),.9,gold);
    }
  }else{
    const r=rise(f,15)*rise(12-age,12)*(16+19*pulse(age+1,4,13));
    if(r) sun(c,p,r,f*.07);
    if(v.hits&&age>=0&&age<16){
      c.globalAlpha*=rise(16-age,10);
      ring(c,v.target,20+age*3,1,gold);
      ring(c,v.ground,18+age*4,.21,'#ff7b30');
    }
  }
};

const fracture:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit,k=rise(f,10)*rise(47-f,12),{x,y,w,h}=v.stage;
  const p=mix(v.source,v.target,ease(rise(f-7,hit-7)));
  if(back){
    shade(c,v,'#16052e',k*.86);
    glow(c,p,61,'#d028ff',k*.63);
    if(v.hits)burst(c,v.target,age,'#ff68de',69);
    c.globalAlpha*=k*.45;
    for(let i=0;i<36;i++){
      const px=x+(i*73+f*3)%w,py=y+i*43%h;
      c.fillStyle=i%2?'#23edff':'#ff2caf';
      c.fillRect(px,py,3+i%8*2,1+i%3);
    }
  }
  c.globalAlpha*=k;
  // 透視方晶在命中格崩解，碎面沿不同方向旋出。
  const breakage=rise(age,15);
  for(let i=0;i<16;i++){
    const a=i*pi/8+f*.065, z=Math.sin(a);
    if((z<0)!==back)continue;
    const r=15+grain(i)*22+(i%4*10+42)*breakage;
    const px=p.x+Math.cos(a)*r,py=p.y+z*r*.75+Math.sin(f+i)*2;
    c.save();c.translate(px,py);c.rotate(a+grain(9*i)*pi+breakage*(i%5));
    c.scale((1-breakage)*(.6+grain(3*i)*1.3),1-breakage);
    facets(c,i%2?'#6c20bf':'#282180',-14,0,3,-8,11,0,0,7);
    facets(c,i%2?'#f678ff':'#71ffff',-14,0,3,-8,11,0,2,-4);
    facets(c,'#ff39be',-12,0,0,7,2,4);
    c.restore();
  }
  if(back && v.hits && age>=-3 && age<12){
    c.globalAlpha*=pulse(age+4,4,16);
    for(let i=0;i<11;i++){
      const a=i*2.4;
      c.save();c.translate(p.x,p.y);c.rotate(a);
      const r=40+grain(i)*42;
      facets(c,i%2?'#78fbff':'#ff9bea',0,0,25,2,32,-4,r,1,33,-2,26,4);
      facets(c,'#cbabff',32,-3,45,-14,36,-4);
      c.restore();
    }
  }
  if(!back && v.hits && age>=0 && age<10){
    c.globalAlpha*=rise(10-age,8);
    for(let i=0;i<15;i++){
      c.fillStyle=i%2?'#ff3cbd':'#3dfdff';
      c.fillRect(v.target.x+Math.sin(f*4+i)*37-14,v.target.y+i*4-29,8+i%7*5,1+i%3);
    }
  }
};

export function drawBloomBuff(c:C,p:P,evade:number,crit:number,time:number) {
  for(let i=0;i<evade;i++)butterfly(c,{x:p.x,y:p.y-i*14},.78,time*5+i);
  for(let i=0;i<crit;i++)sun(c,{x:p.x,y:p.y-i*11},3.3,time*.4);
}

export const bloomEffects:Record<string,Paint>={
  ult_lightless_wyrm_2:maw,ult_petalwing_2:dance,ult_worldtree_2:tree,
  ult_sunpetal_2:corona,ult_chaos_eye_realm:fracture,
};

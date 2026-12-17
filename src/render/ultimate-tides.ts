import { realmEffects } from './ultimate-realms';
import { astralEffects } from './ultimate-astral';
import { cosmosEffects } from './ultimate-cosmos';
import { bloomEffects } from './ultimate-bloom';
import { abyssEffects } from './ultimate-abyss';
import { forgeEffects } from './ultimate-forge';
import { glow } from './dragonStorm';
import { flash, ring, shard } from './fx-details';
import { ease, mix, rise, shade, strikeFrames, type UltimateFx, type UltPoint as P, type UltVisual } from './ultimate-fx-shared';

type C = CanvasRenderingContext2D;
export type Paint = (c:C, f:number, v:UltVisual, back:boolean, beats:readonly number[], cue:number) => void;
const pi = Math.PI;
const pulse = (t:number, peak:number, end:number) => rise(t,peak)*rise(end-t,end-peak);
const ice = '#74ebff';
const ivory = '#fff8d9';

// 以出手位置為原點，局部正 X 軸指向命中位置，避免敵我換邊後角度錯置。
function aim(c:C, a:P, b:P) {
  c.translate(a.x,a.y);
  c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
  return Math.hypot(b.x-a.x,b.y-a.y);
}

function spray(c:C,p:P,age:number,color:string,size:number) {
  if(age<0 || age>=15)return;
  const t=age/15;
  c.save();
  c.globalAlpha*=rise(15-age,6);
  glow(c,p,size,color,.8*rise(7-age,7));
  for(let i=0;i<32;i++) {
    const a=i*2.4, r=size*(.37+i%7*.13)*Math.sqrt(t);
    const x=p.x+Math.cos(a)*r, y=p.y+Math.sin(a)*r*.8+size*t*(t-.64);
    if(i%5===0)flash(c,x,y,2*(1-t),ivory);
    else shard(c,{x,y},a+t*.8,(1-t)*(2+i%7),.6+i%3*.36,color);
  }
  c.restore();
}

const coral:Paint=(c,f,v,back,beats)=>{
  const {source,target,dir}=v;
  const strikes=strikeFrames(beats,v.hits);
  if(back)shade(c,v,'#301843',pulse(f,10,strikes[strikes.length-1]+10)*.42);
  for(const [i,beat] of strikes.entries()){
    const age=f-beat, finish=i===4;
    if(age < -7 || age>14)continue;
    const color=finish?'#ffae34':i%2?'#5efaff':'#ff767a';
    const tip={x:target.x+dir*(finish?6:0),y:target.y+[5,-7,9,-5,0][i]};
    if(back){
      if(v.hits)spray(c,tip,age,color,finish?61:27);
      if(age<0)glow(c,source,23,color,rise(age+7,5));
      continue;
    }
    if(age>4)continue;
    const k=pulse(age+7,7,11);
    c.save(); c.globalAlpha*=k;
    const len=aim(c,source,tip);
    const x=len*(.08+.92*ease(rise(age+4,4)))+Math.max(0,age)*4;
    const w=finish?6:3;
    // 五次刺擊各自展開短促的扇形水刃，末擊加寬。
    for(let j=-3;j<=3;j++) {
      const y=j*w*(1.5-.9*k);
      const n=x*(.8-.1*Math.abs(j));
      shard(c,{x:x-n,y},Math.atan2(-y,n),n,j===0?w:1,color);
    }
    glow(c,{x,y:0},19,color,.85);
    flash(c,x,0,finish?8:4,ivory);
    c.restore();
  }
};

const breath:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit, charge=pulse(f,17,26), power=pulse(age+8,8,22);
  if(back){
    shade(c,v,'#051d4a',pulse(f,17,47)*.6);
    glow(c,v.source,43,'#1faaff',charge);
    if(v.hits)spray(c,v.target,age,ice,71);
    return;
  }
  if(charge) for(let i=0;i<40;i++){
    const t=(i*7+f*2)%29/29, a=i*2.4, r=(1-t)*43;
    const x=v.source.x+Math.cos(a)*r,y=v.source.y+Math.sin(a)*r;
    shard(c,{x,y},a+pi,charge*(2+5*t),.9,ice);
  }
  if(!power)return;
  c.save();
  const length=aim(c,v.source,v.target);
  const end=length*ease(rise(age+7,7));
  c.globalAlpha*=rise(14-age,6);
  // 水柱以獨立像素切片擴張，亮紋由口部向外推進。
  for(let x=0;x<end;x+=1){
    const u=x/length, wave=Math.sin(x*.23-f*1.29);
    const r=power*(4+u*17+wave*1.4+Math.cos(x*.57+f));
    for(const [j,col] of ['#0e66cb','#05bce1','#75f8ff','#fafffe'].entries()){
      const h=r*(1-j*.23);
      c.fillStyle=col;c.fillRect(x,-h,1.4,h*2);
    }
    if((x-6*f+500)%13<2)c.fillRect(x,-r-1,1,2);
  }
  for(let i=0;i<20;i++){
    const t=(i*13+f*5)%61/61, x=t*end;
    shard(c,{x,y:(i%2?1:-1)*power*(7+t*19+i%5)},0,3+i%9,.8,ice);
  }
  glow(c,{x:end,y:0},34,ice,power);
  c.restore();
};

const tusk:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit;
  if(back){
    shade(c,v,'#203559',pulse(f,19,46)*.44);
    const p=mix(v.origin,v.ground,ease(rise(age+12,12)));
    if(age>=-12 && age<=12) {
      glow(c,p,41,ice,pulse(age+12,12,24));
      for(let i=0;i<4;i++)ring(c,p,6+i*8,.24,i%2?ice:'#efffff');
    }
    if(v.hits)spray(c,v.target,age,ice,57);
  }
  if(!v.hits || age < -5 || age>=17)return;
  const k=pulse(age+5,7,22);
  // 從腳下向內合攏的雙牙，碎冰沿外側落回地面。
  for(const sign of [-1,1]){
    c.save(); c.translate(v.ground.x,v.ground.y);c.scale(sign,1);
    c.globalAlpha*=rise(17-age,9);
    for(let y=0;y<58*k;y++){
      const u=y/(58*k), x=16+18*Math.sin(u*pi)-8*u;
      const w=(1-u)*10+1;
      c.fillStyle='#2967bc';c.fillRect(x-w,-y,2*w,1.4);
      c.fillStyle='#7dcfff';c.fillRect(x-w*.6,-y,w*1.5,1.4);
      c.fillStyle='#ddffff';c.fillRect(x+w*.18,-y,w*.78,1.4);
      if(y%9<2)c.fillRect(x-w*.8,-y,w*.9,1);
    }
    for(let j=0;j<6;j++)shard(c,{x:13+j*5,y:0},-1.32+j*.14,k*(18+j*3),3,ice);
    c.restore();
  }
};

const rhino:Paint=(c,f,v,back,[hit])=>{
  const age=f-hit, k=pulse(age+14,14,24);
  if(back){
    shade(c,v,'#263264',pulse(f,17,44)*.4);
    if(v.hits)spray(c,v.target,age,ice,v.cue?76:54);
    if(!k)return;
    for(let i=0;i<24;i++){
      const t=(i*7+f*3)%37/37, p=mix(v.origin,v.ground,t);
      p.y-=i*19%46;
      shard(c,p,v.dir===1?0:pi,k*(7+i%6*4),1,ice);
    }
    return;
  }
  if(v.cue && age>=-9 && age<10) {
    c.save(); c.globalAlpha*=pulse(age+10,8,20);
    for(let i=0;i<12;i++) {
      const a=i*pi/6, r=29+Math.max(0,age+1)*(3+i%4);
      const x=v.target.x+Math.cos(a)*r,y=v.target.y+Math.sin(a)*r;
      shard(c,{x,y},a+pi/2+Math.max(0,age+1)*.16,11,3,'#ffc559');
    }
    c.restore();
  }
  if(!k)return;
  c.save();
  const len=aim(c,v.source,v.target);
  const end=len*(.14+.86*ease(rise(age+8,8)));
  c.globalAlpha*=k;
  for(let j=-2;j<=2;j++){
    const y=j*8*k, n=end*(1-Math.abs(j)*.18);
    shard(c,{x:0,y},Math.atan2(-y,n),n,j===0?10:4,j===0?'#3d85ef':ice);
  }
  for(let i=0;i<5;i++) {
    const x=end*((i*5+f*3)%23/23);
    ring(c,{x,y:0},2+3*i,1,ice,-pi*.35,pi*.7);
  }
  glow(c,{x:end,y:0},32,ice,k);
  c.restore();
};

const aurora:Paint=(c,f,v,back,[hit])=>{
  const {stage,target}=v, age=f-hit, k=rise(f,12)*rise(47-f,10);
  if(back){
    shade(c,v,'#091145',k*.77);
    c.save();c.globalAlpha*=k;
    for(let j=0;j<3;j++){
      const color=['#885bff','#27bfff','#63ffcf'][j];
      const g=c.createLinearGradient(0,0,0,-52);
      g.addColorStop(0,color+'cc');g.addColorStop(.17,color+'88');g.addColorStop(1,color+'00');
      for(let x=0;x<stage.w;x+=2){
        const y=stage.y+32+j*9+14*Math.sin(x*.028+f*.094+j)+5*Math.sin(x*.067-f*.14);
        c.save(); c.translate(stage.x+x,y); c.scale(1,.74+.26*Math.cos(x*.41+f*.3));
        c.fillStyle=g;c.fillRect(0,-52,2,52);
        c.fillStyle=color;c.fillRect(0,0,2,1);c.restore();
      }
    }
    for(let i=0;i<46;i++){
      const x=stage.x+(i*67+f)%stage.w,y=stage.y+8+(i*31+i*i*7)%61;
      flash(c,x,y,1+Math.sin(i+f*.34),'#acffff');
    }
    c.restore();
    if(v.hits)spray(c,target,age,'#9dffff',56);
    if(v.cue && f>=27){
      const strength=pulse(f-27,7,20);
      glow(c,v.origin,64,'#44ffc7',strength);
      for(let i=0;i<12;i++) {
        const x=v.origin.x+Math.cos(i*2.4)*35;
        shard(c,{x,y:v.origin.y-(i*11+f*3)%38},-pi/2,11*strength,1.3,'#70ffd4');
      }
    }
    return;
  }
  const fall=pulse(age+9,9,19);
  if(!fall)return;
  c.save(); c.globalAlpha*=fall;
  for(let i=-4;i<=4;i++){
    const x=target.x+i*7, y=stage.y;
    const len=(target.y-y)*ease(rise(age+9-Math.abs(i),9-Math.abs(i)));
    shard(c,{x,y},pi/2,len,4,'#82ffdf');
    flash(c,x,y+len,4,ice);
  }
  c.restore();
};

const effects:Record<string,Paint>={
  ...forgeEffects,
  ...abyssEffects,
  ...bloomEffects,
  ...cosmosEffects,
  ...astralEffects,
  ...realmEffects,
  ult_coral_lancer_2:coral, ult_dragon:breath, ult_walrus:tusk,
  ult_avalanche_rhino_2:rhino, ult_aurorawhale:aurora,
};

export function addTides(table:Partial<Record<string,UltimateFx>>) {
  for(const [id,paint] of Object.entries(effects)){
    const spec=table[id];
    if(!spec)continue;
    const original=spec.draw;
    spec.draw=(c,layer,f,v)=>{
      if(v.reduced)return original(c,layer,f,v);
      if(layer==='particles')return;
      c.save();paint(c,f,v,layer==='back',spec.impacts,spec.cueFrame ?? 0);c.restore();
    };
  }
}

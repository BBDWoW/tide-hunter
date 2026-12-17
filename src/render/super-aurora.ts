import { glow } from './dragonStorm';
import { flash, ring } from './fx-details';
import type { UltPoint, UltStage } from './ultimate-fx-shared';

// 星鯨輪廓位於兩側資訊欄之間，尾鰭朝向領域的施放方。
const whale = [
  [-31,-4],[-37,-12],[-31,-11],[-25,-7],[-18,-11],[-20,-4],[-26,-1],
  [-13,1],[-4,-5],[9,-9],[22,-8],[30,-3],[31,2],[27,6],[16,9],
  [6,9],[-4,15],[-1,8],[-12,6],[-23,2],[-31,-4],
] as const;
type C = CanvasRenderingContext2D;

export function drawSuperAurora(c:C, stage:UltStage, ground:UltPoint, owner:number, t:number, pulse:number, strength:number) {
  c.save();
  c.globalAlpha*=strength;
  const {x,y,w,h}=stage;
  const sky=c.createLinearGradient(0,y,0,y+h);
  sky.addColorStop(0,'#081339f5');
  sky.addColorStop(.34,'#291453bd');
  sky.addColorStop(.55,'#06528977');
  sky.addColorStop(1,'#15155566');
  c.fillStyle=sky;c.fillRect(x,y,w,h);
  const drift=t*.62;
  // 光幕從兩側伸入，中央留給星座。海面反光使用相同相位。
  for(let j=0;j<2;j++){
    const tint=j?'#5affdb':'#b575ff';
    const g=c.createLinearGradient(0,0,0,-43);
    g.addColorStop(0,tint+'cc');g.addColorStop(.23,tint+'70');g.addColorStop(1,tint+'00');
    c.save();c.translate(x,y);
    for(let i=0;i<w;i+=2) {
      const d=i-w/2;
      const base=40+10*Math.cos(d*.059+drift+j)+j*10+4*Math.sin(d*.13-drift);
      c.globalAlpha=strength*(.3+.6*Math.min(1,Math.abs(d)/88))*(.85+.15*Math.sin(i*2+drift));
      c.translate(0,base);
      c.fillStyle=g;c.fillRect(i,-43,2,43);
      c.fillStyle=tint;c.fillRect(i,0,2,1);
      c.translate(0,-base);
      if((i+j*2)%6===0) {
        c.fillStyle=tint+'77';
        c.fillRect(i+3*Math.sin(t+i),h*.61+(i*13%47)+base*.14,4,1);
      }
    }
    c.restore();
  }
  for(let i=0;i<57;i++){
    c.fillStyle=i%3?'#afffff':'#fff3ae';
    c.fillRect(x+i*83%w,y+5+(i*i*17+i*3)%48,1,1);
  }
  c.save();
  c.translate(x+w/2+30,y+23+1.5*Math.sin(drift)); c.scale(owner === 0 ? .78 : -.78,.78);
  c.beginPath();
  for(const [px,py] of whale)c.lineTo(px,py);
  c.closePath();c.fillStyle='#4bd6fa38';c.fill();
  c.strokeStyle='#a4f8ff';c.lineWidth=.65;c.stroke();
  c.fillStyle='#fff5bd'; c.fillRect(20,0,2,2);
  for(const [i,[px,py]] of whale.entries()){
    if(i%3===0)flash(c,px,py,1.6+.7*Math.sin(t*2+i),'#ffdd82');
    else c.fillRect(px-.5,py-.5,1,1);
  }
  c.restore();
  glow(c,ground,42,'#4dffcf',.3+pulse*.53);
  ring(c,ground,31,.22,'#a6ffed');
  ring(c,ground,34+pulse*7,.23,'#ffdf98',drift,Math.PI*1.45);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4+drift;
    const px=ground.x+33*Math.cos(a), py=ground.y+7*Math.sin(a);
    flash(c,px,py,1.5,'#ffed9f');
    if(pulse>0)flash(c,px,py-(1-pulse)*(24+i*3),3*pulse,'#78ffcd');
  }
  c.restore();
}

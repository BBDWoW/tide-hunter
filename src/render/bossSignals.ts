import { pattern } from '../game/battlePatterns';
import type { BattleState } from '../game/battle';
import type { Rect } from './vfx';
import { pixel, pixelArc, tile } from './skill-fx-helpers';
import { glow } from './dragonStorm';

const ice=tile(['...w...','..wwb..','.wwbbc.','wwbbccd','bwbcccd','bwbcccd','.bcccd.','..bcd..','...d...'],
  {w:'#faffff',b:'#73f7ff',c:'#3792ed',d:'#183f82'});
const leaf=tile(['....g','..ggd','.ggad','gaad.','dd...'],{g:'#c2f870',a:'#41cf78',d:'#09634e'});

const core=['....d....','...dod...','..doyod..','.doywyod.','doywwwyod','doywwoyod','.doyoyod.','..dodod..','...ddd...'];
const magma=tile(core,{d:'#691a2e',o:'#ff5224',y:'#ffb020',w:'#fffcb7'});
const cooled=tile(core,{d:'#2a172e',o:'#6d3744',y:'#905152',w:'#ca7761'});

// 預告只放在霸主輪廓兩側，技能出手時讓出畫面。
export function bossSignal(c:CanvasRenderingContext2D,s:BattleState,r:Rect,t:number) {
  const kind=pattern(s);
  const x=r.x+r.w/2,y=r.y+(r.h??r.w)*.6, radius=Math.min(36,r.w*.54);
  const pulse=Math.sin(t*3);
  c.save();
  if (kind==='frostking' && !s.broken) {
    for (const dir of s.crystalHits ? [1] : [-1,1]) {
      const p={x:x+dir*radius,y:y+dir*pulse*2};
      glow(c,p,15,'#64e6ff',.48);
      ice(c,p.x,p.y,dir,1.9);
      if(s.crystalHits){
        for(let j=0;j<9;j++)pixel(c,'#133e85',p.x-4+j,p.y-3+Math.floor(j/2)+(j===4?2:0),2,1);
      }
      for(let j=0;j<6;j++) {
        const q=t*1.7+j*1.047;
        pixel(c,j%2?'#ffffff':'#4ccfff',p.x+10*Math.cos(q),p.y+12*Math.sin(q),2,2);
      }
    }
  } else if (kind==='lavadragon') {
    for(let i=-1;i<=1;i++) {
      const p={x:x+i*12,y:y+radius*.48+Math.cos(t*2+i)*1.5};
      const hot=i+1<(s.heat??0);
      if(hot)glow(c,p,10,'#ff6326',.85);
      (hot?magma:cooled)(c,p.x,p.y);
      if(hot)for(let j=0;j<4;j++){
        const f=(t*.9+j*.25)%1;
        pixel(c,j%2?'#fff99d':'#ff760f',p.x+Math.sin(i+j*4+t*3)*3,p.y-4-f*10,1,2);
      }
    }
  } else if(kind==='mainframe_leviathan') {
    const col=s.turn%3?'#65ffe8':'#ff476b', scan=y+pulse*radius*.52;
    for(const dir of [-1,1]) {
      const px=x+dir*radius;
      for(const sign of [-1,1]){
        const py=y+sign*radius*.62;
        pixel(c,'#1a1744',px-1,py-(sign>0?7:1),3,9);
        pixel(c,'#1a1744',px-(dir>0?7:1),py-1,9,3);
        pixel(c,col,px,py-(sign>0?6:0),1,7);
        pixel(c,col,px-(dir>0?6:0),py,7,1);
      }
      glow(c,{x:px,y:scan},7,col,.72);
      pixel(c,'#ffffff',px-2,scan,5,1);
    }
    pixel(c,col+'80',x-radius,scan,2*radius,1);
    for(let j=0;j<9;j++)pixel(c,col,x-radius+j*radius*.24,scan-2,2,1);
  } else if(kind==='nether_whale') {
    const center={x,y:y+radius*.49};
    for(let i=0;i<4;i++){
      const a=t*1.6+i*Math.PI*.5;
      // 隱去背側弧線，避免穿過巨鯨身體。
      c.save();
      c.beginPath();
      c.rect(x-radius-6,center.y-1,2*radius+12,12);
      c.clip();
      pixelArc(c,center,radius+3,7,a,1.15,'#391759',3);
      pixelArc(c,center,radius+3,7,a,1.05,'#bd98ff',1);
      c.restore();
      for(let j=0;j<4;j++){
        const f=(j*.25+t*.52)%1, angle=a+j*1.88;
        const p={x:x+Math.cos(angle)*(radius+4-f*7),y:center.y+Math.sin(angle)*8-f*22};
        if(Math.abs(p.x-x)<radius*.68 && p.y<center.y) continue;
        pixel(c,'#421471',p.x-1,p.y-1,3,3);
        pixel(c,'#eeacff',p.x,p.y,1,1);
      }
    }
  } else if(kind==='vine_antler_deer' && !s.broken) {
    for(const dir of [-1,1]) for(let i=0;i<13;i++) {
      const px=x+dir*(radius-5+Math.sin(t+i*.55)*4),py=y+radius*.54-i*2.6;
      pixel(c,'#053934',px-2,py,5,4);
      pixel(c,'#259947',px-1,py,3,3);
      pixel(c,'#b6df43',px,py,1,2);
      if(i%4===0)leaf(c,px+dir*3,py,dir,1.6);
      if(i===Math.floor(t*9)%13){
        glow(c,{x:px,y:py},8,'#a1f443',.85);
        pixel(c,'#fffba0',px-1,py-1,3,3);
      }
    }
  }
  c.restore();
}

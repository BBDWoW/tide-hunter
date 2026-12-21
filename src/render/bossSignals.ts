import { pattern } from '../game/battlePatterns';
import type { BattleState } from '../game/battle';
import type { Rect } from './vfx';
import { pixel, pixelArc, tile } from './skill-fx-helpers';
import { glow } from './dragonStorm';

const ice=tile(['...w...','..wwb..','.wwbbc.','wwbbccd','bwbcccd','bwbcccd','.bcccd.','..bcd..','...d...'],
  {w:'#faffff',b:'#73f7ff',c:'#3792ed',d:'#183f82'});
const leaf=tile(['....g','..ggd','.ggad','gaad.','dd...'],{g:'#c2f870',a:'#41cf78',d:'#09634e'});

// 預告只放在霸主輪廓兩側，技能出手時讓出畫面。
export function bossSignal(c:CanvasRenderingContext2D,s:BattleState,r:Rect,t:number) {
  const kind=pattern(s);
  const x=r.x+r.w/2,y=r.y+(r.h??r.w)*.6, radius=Math.min(37,r.w*.54);
  const pulse=Math.sin(t*3);
  c.save();
  if (kind==='frostking' && !s.broken) {
    for (const dir of s.crystalHits ? [1] : [-1,1]) {
      const p={x:x+dir*radius,y:y+dir*pulse*2};
      glow(c,p,13,'#64e6ff',.8);
      ice(c,p.x,p.y,1,1.6);
    }
  } else if (kind==='lavadragon') {
    for(let i=-1;i<=1;i++) {
      const p={x:x+i*10,y:y+radius*.6};
      const hot=i+1<(s.heat??0);
      if(hot)glow(c,p,10,'#ff6326',.85);
      pixel(c,'#512130',p.x-3,p.y-3,7,7);
      pixel(c,hot?'#ff7136':'#aa5e51',p.x-2,p.y-2,5,5);
      if(hot)pixel(c,'#fff594',p.x-1,p.y-1+pulse,3,2);
    }
  } else if(kind==='mainframe_leviathan') {
    for(const dir of [-1,1]) for(const sign of [-1,1]){
      const px=x+dir*radius,py=y+sign*radius*.56, col=s.turn%3?'#65ffe8':'#ff647e';
      pixel(c,col,px,py-2,1,5);pixel(c,col,px-(dir===1?5:0),py,6,1);
      pixel(c,col,px-2,y+pulse*radius*.45,4,1);
    }
  } else if(kind==='nether_whale') {
    for(let i=0;i<5;i++) pixelArc(c,{x,y:y+radius*.58},radius+i*2,4+i,i+t,2.1,i%2?'#6c47a6':'#bd98ff',1);
  } else if(kind==='vine_antler_deer' && !s.broken) {
    for(const dir of [-1,1]) for(let i=0;i<6;i++) {
      const px=x+dir*(radius-6+Math.sin(t+i*.54)*4),py=y+14-i*5;
      pixel(c,'#075445',px-1,py,3,6);pixel(c,'#8ac44a',px,py,1,6);
      if(i%2)leaf(c,px+dir*2,py,dir,1.5);
    }
  }
  c.restore();
}

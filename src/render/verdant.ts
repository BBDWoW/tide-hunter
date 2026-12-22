import { glow } from './dragonStorm';
import type { Rect } from './vfx';

type C = CanvasRenderingContext2D;
type P = { x: number; y: number };
const PINK = ['#ff79ad', '#ffa3c6', '#ffd1e0'];

function flower(c: C, x: number, y: number, k: number, i: number) {
  x = Math.round(x); y = Math.round(y);
  const stem = Math.round((5 + i % 3 * 2) * k);
  c.fillStyle = '#1c7a49'; c.fillRect(x, y - stem, 1, stem);
  c.fillStyle = '#55c763'; c.fillRect(x + (i % 2 ? 1 : -2), y - Math.ceil(stem / 2), 2, 1);
  if (k < .6) return;
  const top = y - stem;
  c.fillStyle = PINK[i % 2]; c.fillRect(x - 2, top - 1, 5, 2); c.fillRect(x - 1, top - 2, 3, 4);
  c.fillStyle = '#ffe27a'; c.fillRect(x, top - 1, 1, 2);
}

/** 萬物復甦：施放方腳下開滿花、花瓣與綠光往上飄。k 是展開程度（0–1）。 */
export function drawVerdant(c: C, s: Rect & { h: number }, p: P, t: number, k: number) {
  if (k <= 0) return;
  c.save();
  c.globalAlpha *= k;
  const g = c.createLinearGradient(0, s.y, 0, s.y + s.h);
  g.addColorStop(0, '#5fd98a00'); g.addColorStop(.55, '#6fe08a2e'); g.addColorStop(1, '#1f8f5a66');
  c.fillStyle = g; c.fillRect(s.x, s.y, s.w, s.h);
  growTree(c,s,t,k);
  glow(c, p, 44, '#a9ff8a', .4);
  for (let i = 0; i < 13; i++) {
    const a = i / 12 * 2 - 1;
    flower(c, p.x + a * 44, p.y + 11 + Math.sin(i * 2.1) * 3 - Math.abs(a) * 4, Math.min(1, Math.max(0, k * 1.8 - Math.abs(a) * .8)), i);
  }
  for (let i = 0; i < 26; i++) {
    const u = (i * .137 + t * (.07 + i % 3 * .02)) % 1;
    const x = s.x + (i * 67 % s.w) + Math.sin(t * 1.3 + i) * 5, y = s.y + s.h * (1 - u);
    c.globalAlpha = k * Math.min(1, u * 6, (1 - u) * 4) * .85;
    if (i % 3) { c.fillStyle = i % 2 ? '#d5ffb0' : '#8df59a'; c.fillRect(Math.round(x), Math.round(y), 1, 1 + i % 2); }
    else { c.fillStyle = PINK[i % 3 + i % 2]; c.fillRect(Math.round(x), Math.round(y), 2, 1); c.fillRect(Math.round(x) + 1, Math.round(y) + 1, 1, 1); }
  }
  c.restore();
}

// 固定種子的像素樹冠只繪製一次。以每兩列一個色階刻出枝幹，避免縮放時出現細線。
let tree: HTMLCanvasElement | undefined;
function ancientTree() {
  if (tree) return tree;
  const image = document.createElement('canvas');
  image.width = 152; image.height = 96;
  const c = image.getContext('2d')!;
  let seed = 73;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const dot = (color:string,x:number,y:number,w=1,h=1) => {
    c.fillStyle=color; c.fillRect(Math.round(x),Math.round(y),w,h);
  };
  function oval(x:number,y:number,w:number,h:number,color:string) {
    for(let i=-h;i<=h;i++){
      const r=Math.round(w*Math.sqrt(1-i*i/(h*h)));
      dot(color,x-r,y+i,2*r+1);
    }
  }
  // 根部的深色島影與苔蘚
  oval(76,88,46,6,'#184863'); oval(76,86,43,5,'#22866e'); oval(76,85,38,3,'#93df75');
  const wood=['#133849','#473959','#94565a','#d58a59','#ffe398'];
  function limb(nodes:number[][]){
    for(let j=1;j<nodes.length;j++){
      const [x,y,r]=nodes[j-1], [u,v,q]=nodes[j], n=Math.ceil(Math.hypot(u-x,v-y));
      for(let i=0;i<=n;i++){
        const t=i/n, a=x+(u-x)*t, b=y+(v-y)*t, w=Math.round(r+(q-r)*t);
        for(let d=0;d<5;d++){
          const size=Math.round(w*[1,.85,.62,.37,.12][d]);
          if(size) oval(a-w*d*.095,b-w*d*.075,size,size,wood[d]);
        }
      }
    }
  }
  for(const sign of [-1,1]){
    limb([[76,62,7],[76+sign*19,53,5],[76+sign*39,50,3],[76+sign*52,34,1]]);
    limb([[76+sign*18,54,4],[76+sign*23,39,3],[76+sign*18,23,1]]);
    limb([[76,75,10],[76+sign*15,82,6],[76+sign*35,86,1]]);
  }
  limb([[76,85,12],[72,76,10],[78,61,8],[72,52,6],[79,31,4],[76,19,1]]);
  limb([[64,89,3],[78,75,6],[79,68,4],[70,54,2]]);
  limb([[91,89,2],[78,78,4],[72,63,3],[82,44,1]]);
  const greens=['#123d54','#146159','#16845f','#41b668','#95df71','#defb9d'];
  for(const [x,y,w,h] of [[76,37,53,17],[39,39,29,13],[115,39,30,13],[23,43,18,9],[130,45,17,8],[53,29,30,16],[100,28,32,15],[75,18,26,14],[77,36,22,11]]){
    for(let i=0;i<5;i++) oval(x,y-i*1.5,w-i*2,h-i,greens[i]);
    for(let i=0;i<46;i++){
      const a=random()*Math.PI*2, d=Math.sqrt(random()), dx=Math.cos(a)*d, dy=Math.sin(a)*d;
      const X=x+dx*w,Y=y+dy*h,r=2+Math.floor(random()*5);
      const shade=Math.max(0,Math.min(3,Math.floor(1.8-dy*1.6+random()-.5)));
      oval(X,Y,r,Math.ceil(r*.7),greens[shade]);
      oval(X-1,Y-2,r-1,Math.ceil(r*.45),greens[shade+1]);
      dot(greens[shade+2],X-2,Y-3,3);
    }
  }
  for(let i=0;i<34;i++){
    const x=10+random()*132, y=40+Math.abs(x-76)*.16, n=3+random()*13;
    if(Math.abs(x-76)<14) continue;
    for(let j=0;j<n;j+=2) dot(j+3>n?'#fffbbc':'#6ad888',x+Math.sin(j*.4),y+j,2,2);
  }
  for(let i=0;i<146;i++){
    const a=random()*Math.PI*2,d=Math.sqrt(random()),x=76+Math.cos(a)*d*68,y=25+Math.sin(a)*d*19+Math.abs(x-76)*.16;
    if(i%4) {dot('#fffadf',x,y,2); continue;}
    dot('#d16c96',x-2,y,5,2); dot('#ffbbce',x-1,y-2,3,5);
    dot('#fffef6',x-2,y-1,5,2); dot('#ffffff',x,y-2,1,5); dot('#ffb940',x,y);
  }
  return tree=image;
}

function growTree(c:C, s:Rect & {h:number}, t:number, k:number) {
  const x=Math.round(s.x+s.w/2), y=s.y+96;
  const h=Math.round(92*(1-(1-k)**3)), w=Math.round(150*(.42+.58*k));
  if(!h)return;
  c.save();
  c.imageSmoothingEnabled=false;
  glow(c,{x,y:y-h*.63},68,'#fffba2',.44);
  c.drawImage(ancientTree(),x-Math.floor(w/2),y-h,w,h);
  if(k>.75){
    const beat=.5+.5*Math.sin(t*2.6);
    glow(c,{x,y:y-29},17+beat*4,'#83ffd1',.7);
    for(let i=-6;i<=6;i++){
      const r=Math.round((6-Math.abs(i))*.66);
      c.fillStyle='#49d2ae'; c.fillRect(x-r,y-29+i,2*r+1,1);
      c.fillStyle='#ffffbf'; c.fillRect(x-Math.floor(r/2),y-29+i,r+1,1);
    }
    for(let i=0;i<21;i++){
      const u=(i*.473+t*.18)%1, px=x+Math.round(Math.sin(i*12+u*3)*62), py=y-69+Math.floor(68*u);
      c.globalAlpha=k*Math.sin(u*Math.PI);
      c.fillStyle='#fffde7'; c.fillRect(px,py,3,1); c.fillRect(px+1,py-1,1,3);
    }
  }
  c.restore();
}

// 亮點沿花冠外側上升，滿格時在兩側開花，避開角色臉部。
export function drawEssence(c:C,r:Rect,t:number,ratio:number,alpha:number) {
  if (ratio<=0) return;
  c.save();
  const h=r.h ?? r.w, cx=r.x+r.w/2;
  c.globalAlpha*=alpha;
  glow(c,{x:cx,y:r.y+h*.23},r.w*.48,'#d2ff79',ratio*.34);
  for(let i=0;i<Math.ceil(10*ratio);i++){
    const u=(i*.313+t*.42)%1;
    const x=Math.round(cx+(i%2?1:-1)*r.w*(.43+.09*Math.sin(6*u+i)));
    const y=Math.round(r.y+h*(.9-.8*u));
    c.globalAlpha=alpha*Math.sin(Math.PI*u);
    c.fillStyle='#a4ff80'; c.fillRect(x-1,y,3,1);
    c.fillStyle='#fffbd4'; c.fillRect(x,y-1,1,3);
  }
  if(ratio>=1){
    c.globalAlpha=alpha;
    for(const sign of [-1,1]){
      const x=Math.round(cx+sign*r.w*.41),y=Math.round(r.y+h*.32+Math.sin(t*3+sign)*1.5);
      glow(c,{x,y},9,'#ffcc68',.7);
      c.fillStyle='#ff91b7'; c.fillRect(x-3,y-1,7,3); c.fillRect(x-1,y-3,3,7);
      c.fillStyle='#fff6e6'; c.fillRect(x-2,y-2,5,5);
      c.fillStyle='#ffba27'; c.fillRect(x-1,y-1,3,3);
    }
  }
  c.restore();
}

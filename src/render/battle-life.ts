import { fx } from './fx';

type C = CanvasRenderingContext2D;

// 遠方的剪影和水下魚群都使用場景時間，不取用對戰亂數。
export function oceanLife(c:C,t:number,h:number,bleed:number,foam:string,dark:boolean) {
  if (fx.reduce || fx.quality === 'standard') return;
  const w=256+2*bleed;
  c.save();
  for(let i=0;i<3;i++){
    const x=Math.round((t*6+i*119+31)%(w+78))-bleed-78;
    const y=13+i*9;
    c.fillStyle=dark?'#9289dc18':'#fffada29';
    for(let j=0;j<8;j++){
      const height=2+(i*7+j*3)%5;
      c.fillRect(x+j*7,y-height,12,height);
    }
  }
  for(let i=0;i<5;i++){
    const x=Math.round((t*10+139)%(w+60))-bleed-17-i*8;
    const y=h-22+Math.round(Math.sin(t*.9+i)*2)+i%2*4;
    const wing=Math.round(Math.sin(t*3+i)*1.5);
    c.fillStyle=dark?'#d5eaff95':'#10376592';
    c.fillRect(x,y,3,1);
    for(const d of [-1,1]){
      c.fillRect(x+1+d*2,y+Math.sign(wing),1,1);
      c.fillRect(x+1+d*3,y+wing,1,1);
    }
  }
  if(fx.quality==='ultra'){
    for(let i=0;i<11;i++){
      const x=Math.round((t*17+70+i*13%51)%(w+75))-bleed-61;
      const y=h+25+i*11%19+Math.round(2*Math.sin(t*2+i));
      c.fillStyle='#092d544d';c.fillRect(x,y,6,2);c.fillRect(x-2,y-1,1,4);
      c.fillStyle=foam;c.globalAlpha=.32;c.fillRect(x+3,y,2,1);c.globalAlpha=1;
    }
  }
  c.restore();
}

// 平台前緣的碎光和倒影隨水波錯位，避免覆蓋角色。
export function shore(c:C,x:number,y:number,r:number,t:number,foam:string){
  if(fx.reduce || fx.quality==='standard')return;
  c.save();
  for(let i=0;i<9;i++){
    const wave=Math.sin(t*1.6+i*.86);
    const length=Math.round(r*(1-i*.08));
    const left=Math.round(x-length+wave*4);
    c.globalAlpha=.23-i*.021;c.fillStyle='#102857';
    c.fillRect(left,y+8+i*2,length*2,1);
    c.fillStyle=foam;
    c.fillRect(left+Math.round((wave+1)*length*.55),y+9+i*2,Math.ceil(length*.45),1);
  }
  c.restore();
}

export function impactProfile(ratio:number,crit:boolean){
  const force=Math.min(1,Math.max(crit ? .78 : 0,Math.sqrt(Math.max(0,ratio)*2)));
  return { force, distance:1+5*force, pause:force<.52?0:Math.round(80*force) };
}

export function reaction(category:string,hit:number,guard:number,victory:number){
  const heavy=category==='機械'||category==='礦物'||category==='海怪';
  const air=category==='水鳥'||category==='龍'||category==='神獸';
  const cheer=Math.sin(Math.PI*victory);
  const spring=Math.sin(Math.PI*hit);
  return {
    advance:Math.round(cheer*3-guard*3),
    lift:Math.round(spring*(heavy?1:4)+cheer*(heavy?4:air?13:8)),
    heightScale:1-.09*guard-hit*(heavy ? .045 : .08)+cheer*.045,
  };
}

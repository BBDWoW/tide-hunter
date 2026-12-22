import { animatedFx } from './animated-skill-fx';
import { poseAt, type UltimateFx } from './ultimate-fx-shared';
import { pixel } from './skill-fx-helpers';

// 在第 26 格同步原招式命中。輔助技的光環留在施放者身上。
function bloom(code:string, color:string, points:number, offensive=false):UltimateFx {
  const move=animatedFx(code)!;
  return {
    socket:'core', impacts:[26], rearLift:.44, rearCompression:.004,
    pose:f=>poseAt([[0,0,0,1],[7,-3,0,.84],[16,0,11,1.1],[22,2,13,1],
      [26,offensive?12:0,0,.82],[31,4,3,1.06],[41,0,0,1]],f),
    landingShake:f=>f>=26 && f<31 ? (31-f)*.34 : 0,
    draw(c,layer,f,v){
      const {source,target,stage}=v, center=offensive?target:source;
      const phase=Math.min(1,f/26), tail=Math.max(0,(f-26)/21);
      const fade=Math.min(1,f/6,1-tail);
      const x=source.x+(center.x-source.x)*Math.max(0,(phase-.55)/.45);
      const y=source.y+(center.y-source.y)*Math.max(0,(phase-.55)/.45);
      if(layer==='back'){
        c.save();
        c.globalAlpha*=fade*(v.reduced ? .24 : .55);
        c.fillStyle='#0c102f';c.fillRect(stage.x,stage.y,stage.w,stage.h);
        const r=30+phase*26+tail*45;
        const glow=c.createRadialGradient(x,y,1,x,y,r);
        glow.addColorStop(0,'#ffffff');glow.addColorStop(.42,color);glow.addColorStop(1,color+'00');
        c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
        c.restore();
      }
      if(layer==='particles' && !v.reduced){
        c.save(); c.globalAlpha*=fade;
        for(let i=0;i<points*6;i++){
          const a=i*Math.PI/(points*3)+phase*2.2+tail*.45;
          const r=(i%6===0?41:28)*(1.3-.55*phase)+tail*(45+i%4*11);
          const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.66;
          pixel(c,color,px-1,py-1,3,3);
          if(i%6===0){
            pixel(c,'#fffbe8',px-2,py,5,1);
            pixel(c,'#fffbe8',px,py-3,1,7);
          }
        }
        c.restore();
      }
      const frame=Math.floor(f<26 ? move.hitFrame*f/26 : move.hitFrame+(move.frames-move.hitFrame)*(f-26)/22);
      c.save();
      if(move.self)c.translate(source.x,source.y);
      const src=move.self?{x:0,y:0}:source;
      move.draw(c,layer,frame,src,move.self?src:target,false,v.dir,stage,v.drained ? 1 : 0);
      c.restore();
    }
  };
}
export const GEL_ULTIMATES:Record<string,UltimateFx>={
  mi_release:bloom('mi_release','#bf64ff',8,true),
  bing_zero:bloom('bing_zero','#8deaff',6,true),
  yan_special:bloom('yan_special','#9bdcff',5,true),
  xin_special:bloom('xin_special','#32ffcc',4,true),
  you_special:bloom('you_special','#628dff',7,true),
  ya_special:bloom('ya_special','#a9ff62',6),
  huan_special:bloom('huan_special','#db74ff',3),
  hu_special:bloom('hu_special','#ffda42',8,true),
};

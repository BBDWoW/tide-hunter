import { pixel, type AnimatedFx } from './skill-fx-helpers';

function bead(c: CanvasRenderingContext2D, x:number,y:number,r:number,heal=false) {
  const [edge,body,light] = heal ? ['#074967','#16c8ae','#8effda'] : ['#35267a','#9544ef','#ec98ff'];
  for(let j=-r;j<=r;j++){
    const w=Math.round(Math.sqrt(r*r-j*j));
    pixel(c,edge,x-w,y+j,w*2+1);
    if(w>0) pixel(c,j>r*.42?light:body,x-w+1,y+j,w*2-1);
  }
  pixel(c,'#fffaff',x-r*.45,y-r*.55,Math.ceil(r*.6),Math.ceil(r*.35));
}

function attack(hit:number, radius:number, drain:boolean):AnimatedFx {
  const frames=hit+(drain?14:10);
  return { frames, frameMs:46, hitFrame:hit, socket:'core',
    draw(c,layer,f,s,t,miss,_dir,_arena,drainHits) {
      if(layer==='back') return;
      if(f<hit && layer==='front'){
        const p=f/hit;
        for(let i=5;i>=0;i--){
          const u=Math.max(0,p-i*.039);
          bead(c,s.x+(t.x-s.x)*u,s.y+(t.y-s.y)*u-29*Math.sin(u*Math.PI)+i%2*2,
            Math.max(1,Math.round(radius*(1-i*.16)*Math.min(1,p*4))));
        }
      }
      if(f<hit || miss) return;
      const p=(f-hit)/(frames-hit);
      if(layer==='particles'){
        c.globalAlpha*=1-p;
        for(let i=0;i<radius*2;i++){
          const a=i*2.4,r=(12+i%5*8)*Math.sqrt(p);
          bead(c,t.x+Math.cos(a)*r,t.y+Math.sin(a)*r+p*p*18,1+i%3);
        }
      } else if(drain && drainHits) {
        for(let i=0;i<6;i++){
          const u=p*1.6-i*.09;
          if(u<0||u>1)continue;
          bead(c,t.x+(s.x-t.x)*u,t.y+(s.y-t.y)*u+(i%2?16:28)*Math.sin(u*Math.PI),2+i%3,true);
        }
      }
    }
  };
}

export const MI_FX:Record<string,AnimatedFx> = {
  mi_brew:{frames:20,frameMs:50,hitFrame:11,socket:'body',self:true,
    draw(c,layer,f,s){
      for(let i=0;i<12;i++){
        const a=f*.25+i*2.4;
        if(layer!==(Math.sin(a)<0?'back':'front')) continue;
        const u=(f+i*3)%20/20;
        bead(c,s.x+Math.cos(a)*22,s.y+17-u*40,Math.ceil(Math.sin(Math.PI*u)*3)+1,f>11);
      }
    }
  },
  mi_sap:attack(10,5,true),
  mi_melt:attack(14,9,false),
  mi_release:attack(21,13,true),
};

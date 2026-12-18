import type {Rect} from './vfx';
import {pixel,type AnimatedFx} from './skill-fx-helpers';
type C=CanvasRenderingContext2D;
export function soulFog(c:C,t:number,opacity:number){
  c.save();c.globalAlpha*=opacity;
  const g=c.createRadialGradient(128,70,8,128,70,149);
  g.addColorStop(0,'#45062377');g.addColorStop(.6,'#210728d0');g.addColorStop(1,'#080617');
  c.fillStyle=g;c.fillRect(-300,0,856,144);
  for(let i=0;i<88;i++){
    const x=(i*83+t*4)%576-160,y=(i*57-t*8%144+144)%144;
    pixel(c,i%3?'#b72643':'#ff9b7a',x,y,1,2);
    if(i%3===0)pixel(c,'#b01e402c',x-18,y,46,2);
  }
  for(let i=0;i<13;i++){
    const x=i*39-96,y=22+Math.sin(i*7+1)*15+i%2*80;
    const h=Math.round(3*Math.max(0,Math.sin(t*1.4+i*3)));
    if(!h)continue;
    for(let j=-h;j<=h;j++)pixel(c,'#f52b4a',x-6+Math.abs(j)*2,y+j,13-Math.abs(j)*4);
    pixel(c,'#10041c',x-1,y-h,3,2*h+1);
  }
  c.restore();
}
export function drawWounds(c:C,r:Rect,n:number,age:number,alpha:number){
  c.save();c.globalAlpha*=alpha;
  const x=r.x+r.w*.52,y=r.y+(r.h??r.w)*.57;
  for(let i=0;i<Math.min(n,8);i++){
    const dx=x+Math.sin(i*4)*r.w*.19,dy=y+Math.cos(i*2.7)*r.w*.14;
    pixel(c,'#620324',dx-3,dy,6,3);pixel(c,'#d81939',dx-2,dy-1,4,3);
    pixel(c,'#ff6247',dx-2,dy-1,2);
    pixel(c,'#ac072a',dx+1,dy+2,1,Math.round(5*(i===n-1?Math.min(age*3,1):1)));
  }
  if(age<1)for(let i=0;i<27;i++){
    const a=i*2.4,d=age*(12+i%8*5);
    pixel(c,i%2?'#9a082b':'#f82138',x+d*Math.cos(a),y+d*Math.sin(a)-age*25+age*age*39,2,1+i%3);
  }
  c.restore();
}
export const soulFx:Record<string,AnimatedFx>={};
for(const id of ['soul_claw','soul_cut','soul_sick','soul_wash','soul_lost','soul_claim']){
  soulFx[id]={frames:21,frameMs:48,hitFrame:10,socket:'core',
    draw(c,layer,f,s,t,miss,face,arena){
      if(layer!=='front')return;
      const u=Math.min(1,f/10),a=Math.max(0,(f-10)/10),x=s.x+(t.x-s.x)*u,y=s.y+(t.y-s.y)*u-(miss?26*u:0);
      c.save();c.globalAlpha*=1-a;
      if(id==='soul_claw'||id==='soul_cut'){
        for(let j=-1;j<=1;j++)for(let i=-15;i<=15;i++){
          pixel(c,'#650226',x+i*face,y+i+j*7,4,3);
          pixel(c,i%4?'#ff143c':'#ffcec0',x+i*face,y+i+j*7,2);
        }
      }else for(let i=0;i<44;i++){
        const theta=i*2.4+u*3,r=5+i%5*3+a*20;
        const dx=x+Math.cos(theta)*r,dy=y+Math.sin(theta)*r;
        if(id==='soul_wash')pixel(c,'#d5133e',dx,dy-30*(1-u),2,6);
        else pixel(c,id==='soul_sick'?'#b5f460':i%2?'#b12a73':'#ff4954',dx,dy,2,2);
      }
      if(!arena.reduced&&f===10)pixel(c,'#ffcca3',x-15,y,30,2);
      c.restore();
    }};
}

// 血潮從裂開的巨口倒灌，遠處的瞳孔隨潮水開闔。
export function bloodSea(c:C,t:number,bleed:number,stage:{player:{x:number;y:number};enemy:{x:number;y:number}}){
  c.save();
  const w=256+bleed*2, pulse=Math.sin(t*2.6);
  const g=c.createLinearGradient(0,0,0,144);
  for(const [z,color] of [[0,'#130519'],[.29,'#721127'],[.44,'#fa4a47'],[.45,'#9e0c2c'],[.82,'#4c071e'],[1,'#13041c']] as const)g.addColorStop(z,color);
  c.fillStyle=g;c.fillRect(-bleed,0,w,144);
  function oval(x:number,y:number,a:number,b:number,col:string){
    const h=Math.round(b);
    for(let i=-h;i<=h;i++){
      const d=Math.round(a*Math.sqrt(1-i*i/(h*h)));
      pixel(c,col,x-d,y+i,d*2+1);
    }
  }
  function eye(x:number,y:number,r:number,a:number){
    const h=Math.max(1,r*.58*Math.min(1,1.6+Math.sin(t*1.5+a)));
    oval(x,y,r+3,h+3,'#280415');oval(x,y,r+1,h+1,'#af203f');oval(x,y,r,h,'#ff9b78');
    oval(x,y,r*.49,h,'#e41d37');oval(x+Math.sin(t+a)*2,y,r*.21,h,'#130519');
    pixel(c,'#fff6c3',x-2,y-h/2,2,2);
  }
  eye(128,34,22+pulse,0);
  for(let i=0;i<38;i++){
    const x=i*17-176,y=58+Math.sin(i*51)*9;
    oval(x,y,14,11,'#540822');oval(x,y+2,13,9,'#31041d');
    if(i%3===0)eye(x,y,4,i);
  }
  for(let i=0;i<280;i++){
    const x=(i*137+Math.sin(t+i)*4)%w-bleed,y=65+i*23%79;
    pixel(c,Math.abs(x-128)<16+(y-60)*.41?'#ff685590':i%3?'#350621a8':'#e82441a1',x,y,3+i%13,1);
  }
  for(const edge of [0,1]){
    c.save();
    if(edge){c.translate(0,144);c.scale(1,-1);}
    for(let i=0;i<w/9+2;i++){
      const x=i*9-bleed-4,y=4+Math.sin(i*5+edge)*3+pulse;
      oval(x,y-4,9,7,'#25051a');oval(x,y,6,4,'#7c0c28');
      pixel(c,'#d23648',x-3,y+2,5);
      const n=4+(i*7)%9;
      for(let k=0;k<n;k++){
        const a=Math.ceil(3*(1-k/n));
        pixel(c,'#873f46',x-a+k*.19,y+4+k,2*a);
        pixel(c,k>n*.45?'#ffdda0':'#d68c77',x-a+k*.19,y+4+k,a);
      }
      if(!edge&&i%3===0){
        const h=10+Math.floor((t*12+i*59)%20);
        pixel(c,'#920525',x+3,y+4,2,h);pixel(c,'#fe3646',x+4,y+h+4,1,3);
        pixel(c,'#a40729',x+3,y+h+8+(t*39+i*2)%21,2,4);
      }
    }
    c.restore();
  }
  for(const {x,y} of [stage.player,stage.enemy]){
    oval(x,y,47,8,'#2b061c');oval(x,y-2,44,7,'#b5203a');oval(x,y-3,40,5,'#570720');
    for(let i=-3;i<=3;i++){
      const px=x+i*11,py=y+2+Math.cos(i*1.8+t)*1.4;
      oval(px,py,7,4,'#8a0f2b');pixel(c,'#fb5256',px-4,py-2,5,1);
      if(i%2)eye(px,py,3,i);
    }
  }
  c.restore();
}

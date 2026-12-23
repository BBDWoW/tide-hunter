// 本體以底部為支點。垂直壓縮與橫向慣性分別用阻尼彈簧，神影不跟著變形。
export type JellyInput = {
  lunge:number; shake:number; flip:boolean; flash:number;
  enter?:number; ultimatePose?:{advance:number;lift:number;heightScale:number}
};
export function jellyState(){
  return { compression:0, speed:0, lean:0, drift:0, attack:0, hit:false, flash:0, lift:0, entering:false };
}
export type JellyState=ReturnType<typeof jellyState>;

export function stepJelly(state:JellyState, m:JellyInput, dt:number, t:number){
  const pose=m.ultimatePose, attack=m.lunge+(pose?.advance??0), lift=pose?.lift??0;
  const hit=m.shake>0, entering=m.enter!=null && m.enter<.92;
  if((hit&&!state.hit)||(!state.hit && m.flash>state.flash+.08)){
    state.speed+=4.4;
    state.drift-=3.8;
  }
  if(attack>0 && state.attack<=0) state.speed-=2.7;
  if(state.entering && !entering)state.speed+=3.2;
  state.speed+=Math.max(-1,Math.min(2,(state.lift-lift)*.34));
  state.drift+=Math.max(-2,Math.min(2,(state.attack-attack)*.24));
  state.hit=hit;state.flash=m.flash;state.attack=attack;state.lift=lift;state.entering=entering;
  const target=.048*Math.sin(4*t)+.012*Math.sin(8*t+.6)+(1-(pose?.heightScale??1))*.82;
  // 固定步長上限，掉幀、加速或暫停回來都不會放大振幅。
  let remaining=Math.min(.09,Math.max(0,dt));
  while(remaining>0){
    const h=Math.min(1/120,remaining);
    state.speed+=((target-state.compression)*380-11*state.speed)*h;
    state.compression+=state.speed*h;
    state.drift+=((.022*Math.sin(3*t)-state.lean)*235-9*state.drift)*h;
    state.lean+=state.drift*h;
    remaining-=h;
  }
  const height=1-Math.max(-.15,Math.min(.22,state.compression));
  return {height,width:1/Math.sqrt(height),lean:(m.flip?-1:1)*Math.max(-.22,Math.min(.22,state.lean))};
}

import { TapGuard } from './tapGuard';
import {SoulEnding} from './SoulEnding';
import {useEffect,useState} from 'preact/hooks';
import {formOf} from '../game/creature';
import {validOffer} from '../game/soul';
import {type RunState,zoneOf} from '../game/run';
import {drawChart} from '../render/scene';
import {soulFog} from '../render/soul';
import {fx} from '../render/fx';
import {sfx} from '../audio/engine';
import {GameScreen,SceneCanvas,Win,type Viewport} from './layout';
import {Sprite} from './components';

export function SoulGate({run,vp,choose}:{run:RunState;vp:Viewport;choose:(ids?:string[])=>boolean}){
  const [ids,setIds]=useState<string[]>([]),[select,setSelect]=useState(false),[error,setError]=useState(false);
  const {victims,winner,phase}=run.soul!;
  const [index,setIndex]=useState(0);
  const defeat=phase==='defeat', victim=defeat?run.party[index]:victims?.[index], reward=phase==='reward';
  const submit=(offer?:string[])=>setError(!choose(offer));
  useEffect(()=>{
    if(!victim){sfx(reward?'reveal':'debuff');return;}
    const hit=setTimeout(()=>sfx('hit'),470);
    const next=setTimeout(()=>setIndex(i=>i+1),fx.reduce?850:1470);
    return ()=>{clearTimeout(hit);clearTimeout(next);};
  },[victim,reward]);
  if(defeat&&!victim)return <GameScreen vp={vp} scene={<SoulEnding done={()=>submit()}/>}/>;
  const hero=run.party.find(m=>m.uid===winner);
  const enough=run.party.length>3;
  const allowed=validOffer(run.party,ids);
  const line=error?'航程存檔失敗，請再試一次。':defeat?'沒有靈魂能離開這片海。':victim?'祭品已收下。':hero?'最後一擊的夥伴全能力提升 50%，獲得「取魂」。':reward?'獲得超異常能力「失魂」。':select?'依序選三隻。確認後永久離開本局，須留一隻能戰鬥的夥伴。':enough?'交出三個靈魂，或讓我親手來拿。':'隊伍不足四隻，無法獻祭。';
  return <GameScreen vp={vp} scene={<SceneCanvas label="取魂者" draw={(c,t)=>{
    drawChart(c,t,run.route,run.station,run.picked,run.path,run.seed,zoneOf(run).theme);
    soulFog(c,fx.reduce?0:t,reward&&!victim?0.6:1);
  }}/>} overlay={<div class="soul-overlay">
    <div class="soul-idol"><Sprite form={hero?.form??'soul_taker'} size={420} mutant={hero?.mutant}/></div>
    {victim&&<div key={victim.uid} class={fx.reduce?'offering quiet':'offering'}>
      {[0,1].map(i=><div key={i}><Sprite form={victim.form} size={285} mutant={victim.mutant}/></div>)}
      {!fx.reduce&&Array.from({length:42},(_,i)=><i style={{'--dx':Math.sin(i*7)*(25+i*2)+'px','--dy':Math.cos(i*7)*(26+i*2)+'px'}}/>)}
    </div>}
  </div>} dock={<div class="dock-split soul-dialog"><TapGuard on={`${phase}-${select}-${!!victim}`} />
    <Win class="msg"><p class="msg-text"><b>{victim?formOf(victim).name:hero?formOf(hero).name:'取魂者'}</b>　<span>{line}</span></p></Win>
    <Win class="cmd"><div class="soul-menu">
    {defeat?<span>……</span>:reward? <button disabled={!!victim} onClick={()=>submit()}>{victim?(index+1)+'/3':'繼續航行'}</button>:select?<>
      {run.party.map(m=><button key={m.uid} disabled={ids.length===3&&!ids.includes(m.uid)} aria-pressed={ids.includes(m.uid)}
        onClick={()=>setIds(ids.includes(m.uid)?ids.filter(id=>id!==m.uid):[...ids,m.uid])}>
        {ids.includes(m.uid)?ids.indexOf(m.uid)+1:'◇'} <span>{formOf(m).name}</span> Lv.{m.lv}</button>)}
      <button onClick={()=>{setSelect(false);setIds([]);}}>返回</button>
      <button disabled={!allowed} onClick={()=>submit(ids)}>確認獻祭</button>
    </>:<>
      <button disabled={!enough} onClick={()=>setSelect(true)}>獻祭三隻・失魂</button>
      <button onClick={()=>submit()}>挑戰取魂者・取魂</button>
    </>}
    </div></Win>
  </div>}/>;
}

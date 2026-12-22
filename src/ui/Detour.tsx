import { TapGuard } from './tapGuard';
import {useRef,useState} from 'preact/hooks';
import {seas,type Sea} from '../data/hidden';
import {zoneOf,type RunState} from '../game/run';
import {drawFishing} from '../render/scene';
import {fx} from '../render/fx';
import {GameScreen,SceneCanvas,Win,type Viewport} from './layout';
import {MenuItem} from './Screens';
import {Sprite} from './components';

export function DetourView({run,vp,choose}:{run:RunState;vp:Viewport;choose:(yes:boolean)=>void}){
  const a=run.adventure!, id=a.pending!, fed=a.friend==='fed';
  const sea=id in seas?id as Sea:undefined;
  const legend=id==='legend';
  const [ready,setReady]=useState(!legend);
  const elapsed=useRef(0);
  const [title,line,yes,no]=id==='rescue'?['纏網的潮仔','船邊有隻小魚，尾鰭被廢網勒出一道白痕。','剪開漁網','繼續航行']:
    id==='shoal'?['白痕的主人','整群潮仔在船邊轉圈。帶頭那隻尾巴上，有道熟悉的白痕。','餵食魚群','收下捕捉餌 ×2']:
    id==='return'?['白痕歸來','怒濤鯊把船推離暗礁。牠輕拍尾鰭，露出一道白痕。',fed?'全隊回復 50%':'全隊回復 25%',fed?'傳說餌 ×2':'傳說餌 ×1']:
    id==='legend'?['無聲的海',ready?'黑影在船底停住了。要把釣線放下去嗎？':'風停了。連魚群都不見了……','向黑影拋竿','讓牠離開']:
    [seas[id].name,seas[id].line,seas[id].action,'回原釣點'];
  return <GameScreen vp={vp} scene={<SceneCanvas label={title} draw={(c,t,dt)=>{
    const time=elapsed.current+=dt;
    if(!ready && time>(fx.reduce?1.5:5.4))setReady(true);
    drawFishing(c,legend?Math.min(t,.9):t,dt,{phase:'choose',bobX:170,shadows:legend&&time<.85?[{x:127,size:1},{x:163,size:2},{x:213,size:1}]:[],sel:-1,castT:0,power:0,spot:'none',theme:sea?seas[sea].theme:zoneOf(run).theme,sea,hush:legend?(fx.reduce?2.9:Math.min(4.55,Math.max(0,time-.65))):undefined});
  }}/>} overlay={!sea&&!legend?<div style={{position:'absolute',left:'48%',top:'41%',display:'flex',alignItems:'center'}}>
    {id==='shoal'&&<Sprite form="water1" size={35}/>}<Sprite form={id==='return'?'water3a':'water1'} size={id==='return'?86:56}/>{id==='shoal'&&<Sprite form="water1" size={40}/>}
  </div>:undefined} dock={<div class="dock-split"><TapGuard on={ready} />
    <Win class="msg"><p class="msg-text"><b class="accent">{title}</b><br/><span>{line}</span></p></Win>
    <Win class="cmd"><div class="cmd-grid">{ready?<><MenuItem hot onClick={()=>choose(true)}>{yes}</MenuItem><MenuItem onClick={()=>choose(false)}>{no}</MenuItem></>:<span aria-live="polite">……</span>}</div></Win>
  </div>}/>;
}

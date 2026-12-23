import type { Skill } from './skills';
import type { Form } from './creatures';

export const ORIGIN = 'origin';
export const ancestor: Form = {
  id: ORIGIN, name:'始祖。布格諾諾', family:ORIGIN, stage:3, rarity:'UR', category:'海怪',
  elems:[], sprite:ORIGIN, pal:'tide', secret:true,
  base:{hp:300,atk:220,def:200,spd:130}, ability:'genesis', extra:['resonate','awaken','myriad'],
  learn:[[1,'og_snap'],[1,'og_zero'],[1,'og_eat'],[1,'og_create']],
  desc:'萬物初生之時，四道微光在牠的夢裡，第一次有了名字。'
};
export const originMoves: Skill[] = [];
function move(id:string,name:string,elem:Skill['elem'],power:number,cost:number,desc:string,acc=100) {
  originMoves.push({id,name,elem,power,cost,desc,acc,anim:'beam'});
}
move('og_snap','原初彈指',null,55,0,'必中，額外造成對手最大生命 3% 傷害。');
move('og_zero','萬物歸零',null,80,2,'清除對手強化階級，對護盾傷害加倍，破盾回復 1 能量。');
move('og_eat','星河吞噬',null,110,3,'吸血 50%，另吸收對手最大生命 5% 增加生命上限。每場限三次。');
move('og_create','創世與毀滅',null,150,4,'無視一半防禦，甦醒後威力 200。冷卻兩回合。',90);

export const crystals: Record<string,{color:string;mark:string;effect:string}> = {};
function crystal(key:string,color:string,mark:string,elem:Skill['elem'],effect:string,
  name:string,power:number,cost:number,desc:string,blessing:string,bp:number,detail:string){
  crystals[key+'3']={color,mark,effect};
  move('og_'+key,name,elem,power,cost,desc);
  move('gift_'+key,blessing,elem,bp,3,detail);
}
crystal('mi','#66faff','poison','water','命中追加兩層中毒。','萬毒降臨',75,2,'追加三層中毒。','萬毒始源',90,'雙方增加三層中毒，自身回復 20% 生命。');
crystal('bing','#b9eaff','freeze','ice','命中追加兩層寒氣。','永恆凍土',85,3,'追加三層寒氣，對手速度下降一階。','永冬紀元',100,'追加三層寒氣，成功冰凍時自身速度提升兩階。');
crystal('yan','#ff7954','burn','fire','命中有 50% 機率灼傷，灼傷傷害加倍。','創世神炎',95,3,'灼傷並立即引爆一次。','不滅星火',95,'灼傷並立即引爆兩次。');
crystal('xin','#44ffbb','glitch','data','命中有 50% 機率造成資料錯亂，自擊率提高至 50%。','世界錯誤',80,2,'造成資料錯亂三回合。','禁忌代碼',85,'造成資料錯亂三回合，自擊率 50%。');
crystal('you','#bb79ff','blind','dark','吸取直接傷害的 25%。','深淵索命',100,3,'吸取全部直接傷害。','深淵輪迴',100,'吸取全部直接傷害，對致盲者全能力下降一階。');
crystal('ya','#aaff67','parasite','grass','每回合回復 5%，溢出轉護盾，最多 30%。','世界樹之心',0,3,'回復最大生命 30%，獲得 20% 護盾。與溢補護盾合計最多為最大生命的 30%。','創世之花',0,'回復 35% 生命，累積最大生命 20% 的精華。');
crystal('huan','#ef9aff','sleep','dark','入場獲得兩道幻影，每三回合補一道，上限三道。','無限鏡界',70,2,'獲得兩道幻影。','虛無分身',90,'補滿幻影，下一次反擊傷害加倍。');
crystal('hu','#ffe157','para','elec','命中偷取 1 能量，30% 機率麻痺。','天罰雷獄',90,3,'偷取 2 能量，50% 機率麻痺。','神罰降世',100,'立即放電並偷取 2 能量。');
/** 始祖的四枚結晶：剛好四種不重複才算有效，回傳固定順序，無效回傳 null */
export function cleanMaterials(x:unknown):string[]|null {
  if(!Array.isArray(x) || x.length!==4 || new Set(x).size!==4 || x.some(id=>typeof id!=='string'||!Object.hasOwn(crystals,id)))return null;
  return Object.keys(crystals).filter(id=>x.includes(id));
}
export const sameMaterials=(a:unknown,b:unknown)=>{
  const x=cleanMaterials(a),y=cleanMaterials(b);
  return !!x && !!y && x.join()===y.join();
};
export function extraMoves(m:{form:string;blessed?:boolean;materials?:string[]}) {
  if(m.form===ORIGIN) return (m.materials??[]).map(id=>'og_'+id.slice(0,-1));
  const family=m.form.slice(0,-1);
  return m.blessed && crystals[family+'3'] ? ['gift_'+family] : [];
}

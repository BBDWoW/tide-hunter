import assert from 'node:assert/strict';
import { active, canAfford, createBattle, dealDamage, doAction, resolveTurn, skillFor, volOf, type Action, type BEvent } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { SKILLS } from '../../src/data/skills';
import { sanitizeAction, learnableSkills } from '../../src/game/pvp';

function duel(skill: string, left='water3a') {
  const mon = (id:string) => ({...makeMon(id,30,false,false,()=>.5),hpFixed:3000,hp:3000});
  const a = mon(left);
  a.skills = [skill];
  const s = createBattle(makeRng(18),{name:'甲',team:[a,mon('fire1'),mon('grass1')]},
    {name:'乙',team:[mon('gull2'),mon('fire1')]},false);
  volOf(s,0).sightUntil = 5;
  return s;
}
const move:Action={type:'skill',slot:0};
const pass:Action={type:'pass'};
for(const [id,shield,hpLoss,remaining] of [
  ['rockslide',200,0,50],['crabcannon',60,70,0],['sharkrend',200,35,135],
  ['thornburst',200,50,150],['crabcannon',0,100,0],['rockslide',101,32,0],
] as const) {
  const s=duel(id,'cannoncrab'), ev:BEvent[]=[];
  volOf(s,1).shield=shield;
  assert.equal(dealDamage(s,1,100,1,false,null,ev,SKILLS[id]),hpLoss);
  assert.equal(volOf(s,1).shield,remaining);
  const broke=shield>0 && !remaining;
  assert.equal(ev.filter(e=>e.t==='dmg' && e.shieldBroken).length,Number(broke));
  assert.equal(volOf(s,0).energy,2+Number(broke));
}
for(const id of ['sharkrend','crabcannon']) {
  const s=duel(id);
  s.final={phase:2,ally:1,ultIn:4,rodCd:0,rodUses:0,summonShield:150};
  assert.equal(dealDamage(s,1,100,1,false,null,[],SKILLS[id]),0);
  assert.equal(s.final.summonShield,50);
  assert.equal(dealDamage(s,1,100,1,false,null,[],SKILLS[id]),50);
  assert.equal(volOf(s,0).stages.spd,0);
}
{
  const s=duel('sharkrend');
  volOf(s,1).shield=1;
  doAction(s,0,move,[]);
  assert.equal(volOf(s,0).stages.spd,1);
}
for(const id of ['baton','ward_pass','tide_exit']) {
  const s=duel(id), v=volOf(s,0);
  v.stages={atk:5,def:-2,spd:1}; v.shield=101;
  const a:Action={...move,replacement:2};
  assert.deepEqual(sanitizeAction(a),a);
  assert.equal(sanitizeAction({...a,replacement:6}),null);
  doAction(s,0,a,[]);
  assert.equal(s.sides[0].active,2);
  assert.equal(v.shield,0);
  assert.equal(volOf(s,0).shield,id==='ward_pass'?50:0);
  assert.deepEqual(volOf(s,0).stages,id==='baton'?{atk:3,def:0,spd:1}:{atk:0,def:0,spd:0});
  assert.equal(active(s,1).hp<3000,id==='tide_exit');
  const bound=duel(id);
  volOf(bound,0).bindUntil=bound.turn;
  assert.equal(canAfford(bound,0,0),id==='tide_exit');
  if (id==='tide_exit') doAction(bound,0,a,[]);
  assert.equal(bound.sides[0].active,0);
  const solo=duel(id);
  solo.sides[0].team.splice(1);
  assert.equal(canAfford(solo,0,0),id==='tide_exit');
}
for (const b of [{type:'switch',to:1},{type:'skill',slot:0,replacement:1}] as Action[]) {
  const s=duel('pursue'), plain=duel('pursue');
  active(s,1).skills=['baton'];
  const leaving=active(s,1);
  const ev=resolveTurn(s,[move,b]);
  resolveTurn(plain,[move,pass]);
  assert.ok(3000-leaving.hp > 1.7*(3000-active(plain,1).hp));
  assert.equal(s.sides[1].active,1);
  assert.ok(ev.findIndex(e=>e.t==='dmg')<ev.findIndex(e=>e.t==='switch'));
  const ko=duel('pursue');
  active(ko,1).skills=['baton']; active(ko,1).hp=1;
  resolveTurn(ko,[move,b]);
  assert.equal(ko.sides[1].active,0);
  assert.ok(ko.needSwitch[1]);
}
for(let energy=1;energy<=5;energy++){
  for(const id of ['surge_dump','spark_bank','last_ember']){
    const s=duel(id,'fire1'),v=volOf(s,0);
    v.energy=energy;
    if(id==='surge_dump' && energy===1){assert.ok(!canAfford(s,0,0));continue;}
    const sk=skillFor(active(s,0),0,s);
    assert.equal(sk.power,id==='surge_dump'?80+25*(energy-2):id==='last_ember'?30+15*(5-energy):45);
    doAction(s,0,move,[]);
    assert.equal(v.energy,id==='surge_dump'?0:id==='last_ember'?energy-1:Math.min(5,energy+1));
    assert.equal(v.shield,id==='spark_bank' && energy===5?300:0);
  }
}
for (const [form,id] of Object.entries({gull2:'baton',water3a:'pursue',water2:'tide_exit',cannoncrab:'ward_pass',dragon:'surge_dump',zapeel:'spark_bank',fire3a:'last_ember'}))
  assert.ok(learnableSkills(form,30).includes(id));
console.log('普通盾、召喚護盾、追獵、交接與能量策略通過');

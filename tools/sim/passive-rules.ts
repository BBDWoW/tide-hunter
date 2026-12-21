import assert from 'node:assert/strict';
import { active, applyStatus, applyStatus2, battleStats, createBattle, doAction, effSpeed,
  forcedSwitch, hasAb, resolveTurn, switchIn, type Action } from '../../src/game/battle';
import { ultStatuses } from '../../src/game/battleFinal';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';

function duel(left: string[], right: string[]) {
  const mon = (id: string) => ({ ...makeMon(id, 30, false, false, () => .5), hp: 5000, hpFixed: 5000 });
  return createBattle(makeRng(42), {name: '甲', team: left.map(mon)}, {name: '乙', team: right.map(mon)}, false);
}
const pass: Action = {type:'pass'};
const attack: Action = {type:'skill', slot:0};
for (const pvp of [false,true]) {
  const s = duel(['water1','gull1'], ['dragon']);
  s.pvp = pvp;
  resolveTurn(s, [{type:'switch',to:1}, pass]);
  const bird = active(s,0), speed = battleStats(s,0).spd;
  assert.equal(effSpeed(s,0), 2*speed);
  active(s,1).lv = 24;
  bird.skills = active(s,1).skills = ['watergun'];
  assert(effSpeed(s,1)>speed && effSpeed(s,1)<2*speed);
  const first = () => resolveTurn(s,[attack,attack]).find(e => e.t === 'use')?.side;
  assert.equal(first(),0);
  assert.equal(effSpeed(s,0),speed);
  assert.equal(first(),1);
  switchIn(s,0,0,[]);
  forcedSwitch(s,0,1);
  assert.equal(effSpeed(s,0),2*speed);
}
for (const [form,st] of [['dragon','poison'],['whale','freeze'],['chubby1','burn'],['bonebream','bleed']] as const) {
  const s=duel(['fire1'],[form]);
  assert.equal(applyStatus(s,1,st,[]),false);
  assert.equal(applyStatus2(s,1,st,[]),false);
  for(let i=0;i<50;i++){
    ultStatuses(s,[],1);
    assert.notEqual(active(s,1).status,st);
    assert.notEqual(active(s,1).status2,st);
  }
}
for(const form of ['dragon','bonebream','grass1']){
  const s=duel(['cinderbone'],[form]);
  active(s,0).ult=100;
  doAction(s,0,{type:'skill',slot:-3},[]);
  assert.equal(active(s,1).status2??null,form==='grass1'?'bleed':null);
}
{
  const s=duel(['primal_script_2','dragon'],['dragon','dragon']);
  const target=active(s,1);
  active(s,0).ult=100;
  doAction(s,0,{type:'skill',slot:-3},[]);
  assert.deepEqual(s.nulled,[target.uid]);
  switchIn(s,0,1,[]);
  assert.equal(hasAb(s,target,'waterbarrier'),false);
  assert.equal(hasAb(s,active(s,0),'waterbarrier'),true);
  assert.equal(applyStatus2(s,1,'bleed',[]),true);
  switchIn(s,1,1,[]);
  assert.equal(applyStatus2(s,1,'bleed',[]),false);
  const room=duel(['dragon'],['dragon']);
  assert.equal(applyStatus(room,0,'burn',[]),false);
  switchIn(s,1,0,[]);
  assert.equal(applyStatus(s,1,'burn',[]),true);
}
console.log('先發制人、雙欄免疫、同形態與跨場特性封鎖檢查通過');

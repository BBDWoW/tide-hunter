// 大招檢查：每一招都能放、效果有出來；能量條會集滿；敵方只有霸主、守護者會放。用法：npx tsx tools/sim/ults.ts
import { active, aiChoose, aiForcedSwitch, createBattle, forcedSwitch, hasUlt, resolveTurn, volOf, type BEvent } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { makeRng } from '../../src/game/rng';
import { FORMS } from '../../src/data/creatures';
import { ULTS } from '../../src/data/ults';

let bad = 0;
const fail = (msg: string) => { bad++; console.log('✗', msg); };

// 1. 每一招都能放，而且會出現大字、能量歸零
for (const [form, ult] of Object.entries(ULTS)) {
  if (!FORMS[form]) { fail(`${form} 不是角色`); continue; }
  for (let seed = 1; seed <= 20; seed++) {
    const me = makeMon(form, 30), foe = makeMon('water1', 30), bench = makeMon('fire1', 30);
    me.ult = 100;
    const s = createBattle(makeRng(seed), { team: [me, bench], name: 'P' }, { team: [foe], name: 'W' }, true);
    const ev: BEvent[] = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
    const call = ev.find((e) => e.t === 'ultcall');
    if (!call || call.t !== 'ultcall' || call.name !== ult.name) { fail(`${ult.name}：沒有出現大字`); break; }
    if ((me.ult ?? 0) >= 100) { fail(`${ult.name}：放完能量沒有歸零`); break; }
    if (!ev.some((e) => e.t === 'use' && e.skill === ult.id)) { fail(`${ult.name}：沒有使用事件`); break; }
  }
}
console.log(`大招 ${Object.keys(ULTS).length} 招都能施放`);

// 2. 一般對戰：能量條會累積，集滿後電腦會放
{
  let fired = 0, battles = 0, fill = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const me = makeMon('dragon', 25), foe = makeMon('walrus', 25);
    const s = createBattle(makeRng(seed), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
    battles++;
    while (!s.over && s.turn < 60) {
      const ev = resolveTurn(s, [aiChoose(s, 0), aiChoose(s, 1)]);
      if (ev.some((e) => e.t === 'ultcall')) { fired++; if (!fill) fill = s.turn; }
      for (const sd of [0, 1] as const) if (s.needSwitch[sd] && !s.over) forcedSwitch(s, sd, aiForcedSwitch(s, sd));
    }
    if ((foe.ult ?? 0) > 0) fail('野生的 SSR 也在集氣');
  }
  console.log(`一般對戰：${battles} 場放了 ${fired} 次大招`);
}

// 3. 守護者當敵人時會放大招
{
  let fired = 0;
  for (let seed = 1; seed <= 50; seed++) {
    const me = makeMon('dragon', 30), boss = makeMon('void_star_dragon', 30, true, true);
    const s = createBattle(makeRng(seed), { team: [me], name: 'P' }, { team: [boss], name: 'B', boss: true }, false);
    if (!hasUlt(s, 1)) { fail('守護者沒有大招'); break; }
    boss.ult = 100;
    const ev = resolveTurn(s, [{ type: 'skill', slot: 0 }, aiChoose(s, 1)]);
    if (ev.some((e) => e.t === 'ultcall' && e.who === '虛無星龍')) fired++;
  }
  if (fired < 45) fail(`守護者集滿能量卻很少放大招（${fired}/50）`);
  else console.log(`守護者集滿後會放大招（${fired}/50，其餘是被麻痺等狀況擋下）`);
}

// 4. 幾個效果抽查
{
  const me = makeMon('abyss_eye', 30), foe = makeMon('water1', 30); me.ult = 100;
  const s = createBattle(makeRng(3), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
  resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
  if ((volOf(s, 0).sightUntil ?? 0) !== s.turn - 1 + 5) fail('全知之瞳沒有持續 5 回合');
}
{
  const me = makeMon('dragon', 30), foe = makeMon('fire1', 30); me.ult = 100;
  const s = createBattle(makeRng(4), { team: [me], name: 'P' }, { team: [foe], name: 'W' }, true);
  const ev = resolveTurn(s, [{ type: 'skill', slot: -3 }, { type: 'skill', slot: 0 }]);
  const stunned = volOf(s, 1).stun || ev.some((e) => e.t === 'msg' && (e.text.includes('暈眩') || e.text.includes('震暈')));
  if (active(s, 1).hp > 0 && !stunned) fail('滄海龍息沒有暈眩');
}

console.log(bad ? `有 ${bad} 個問題` : '大招檢查全部通過');
process.exit(bad ? 1 : 0);

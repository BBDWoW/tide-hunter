// 整體難度估算：各海域霸主、最終決戰，在不同潮位（★）下的勝率。
// 玩家方：5 隻，從前面海域的野生名單挑（取進化後的樣子），等級＝霸主等級 −1，八成 HP，有 2 張攻擊能力卡。
// 電腦操作、不用道具，所以實際玩家會比這個數字好打一些。用法：npx tsx tools/sim/difficulty.ts
import { createBattle, resolveTurn, aiChoose, aiForcedSwitch, forcedSwitch, startFinal, canRod, type Action } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { makeRng, next } from '../../src/game/rng';
import { FORMS } from '../../src/data/creatures';
import { ZONES, foeMods, newRun, makeFinalBoss, rollEncounter, type RunState } from '../../src/game/run';
const evolved = (id: string, lv: number) => { let f = id; for (let g = 0; g < 4; g++) { const e = FORMS[f].evolve?.find((x) => lv >= x.level && !x.zone); if (!e) break; f = e.to; } return f; };
function run(zone: string, zoneNo: number, star: number): RunState {
  const r = newRun(makeMon('water1', 5)) as RunState; r.zone = zone as never; r.zoneNo = zoneNo; r.star = star;
  r.route[r.station] = [{ kind: 'boss' } as never]; return r;
}
function rate(zone: string, zoneNo: number, star: number, pools: string[], final = false, N = 300) {
  let win = 0;
  for (let i = 0; i < N; i++) {
    const r = run(zone, zoneNo, star), rng = makeRng(i * 7 + 1);
    const enemy = final ? makeFinalBoss(r) : rollEncounter(r, 0, { rarity: 'N', size: 2, x: 120 } as never).mon;
    const lv = Math.min(30, enemy.lv - 1);
    const team = Array.from({ length: 5 }, () => { const id = pools[Math.floor(next(rng) * pools.length)]; const m = makeMon(evolved(id, lv), lv); m.hp = Math.ceil(m.hp * 0.85); return m; });
    const s = createBattle(makeRng(i), { team, name: 'P', mods: { atk: 1.2, def: 1, energy: 0, crit: 0 } }, { team: [enemy], name: 'B', boss: true, mods: foeMods(r) }, true);
    if (final) startFinal(s);
    while (!s.over && s.turn < 200) {
      let a: Action = aiChoose(s, 0); if (final && canRod(s)) a = { type: 'rod' };
      resolveTurn(s, [a, aiChoose(s, 1)]);
      for (const sd of [0, 1] as const) if (s.needSwitch[sd] && !s.over) forcedSwitch(s, sd, aiForcedSwitch(s, sd));
    }
    if (s.over?.winner === 0) win++;
  }
  return `${Math.round((win / N) * 100)}%`.padStart(4);
}
const P = (z: string) => ZONES[z as keyof typeof ZONES].pool;
const rows: [string, string, number, string[], boolean][] = [
  ['淺灘霸主 鯨嘯', 'shallows', 0, P('shallows'), false],
  ['冰原霸主 冰冠海豹王', 'ice', 1, [...P('shallows'), ...P('ice')], false],
  ['裂谷霸主 熔岩海龍王', 'lava', 1, [...P('shallows'), ...P('lava')], false],
  ['資料海霸主 主機海皇', 'cyber', 2, [...P('ice'), ...P('lava'), ...P('cyber')], false],
  ['深淵霸主 冥海巨鯨', 'abyss', 2, [...P('ice'), ...P('lava'), ...P('abyss')], false],
  ['最終決戰 統領者', 'abyss', 2, [...P('ice'), ...P('lava'), ...P('cyber'), ...P('abyss')], true],
];
console.log('對手'.padEnd(16), '★0   ★1   ★2   ★3   ★5');
for (const [name, z, zn, pool, fin] of rows) console.log(name.padEnd(14, '　'), [0, 1, 2, 3, 5].map((st) => rate(z, zn, st, pool, fin)).join(' '));

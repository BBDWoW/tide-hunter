// 英文翻譯檢查：en.json 的譯文不能殘留中文、{0} 佔位符要對得上；生物、技能、能力卡、道具、場地、海域、事件文字在英文模式下都要翻得出來。用法：npx tsx tools/sim/i18n.ts
import assert from 'node:assert/strict';
import en from '../../src/i18n/en.json';
import { englishTranslator } from '../../src/i18n/translate';
import { FORMS, ABILITIES } from '../../src/data/creatures';
import { SKILLS, FIELDS } from '../../src/data/skills';
import { BOONS, BOON_STYLE, BOON_TIER, LURES } from '../../src/data/boons';
import { HELD } from '../../src/data/held';
import { DOMAINS } from '../../src/data/domains';
import { ELEM, RARITY } from '../../src/data/types';
import { ZONES } from '../../src/game/run';
import { STATUS_NAME, aiChoose, aiForcedSwitch, createBattle, forcedSwitch, resolveTurn } from '../../src/game/battle';
import { makeMon } from '../../src/game/creature';
import { EVENTS } from '../../src/game/events';
import { makeRng, next } from '../../src/game/rng';
import { newRun } from '../../src/game/run';

const HAN = /\p{Script=Han}/u;
const messages = en as Record<string, string>;
const placeholders = (s: string) => [...s.matchAll(/\{(\d+)\}/g)].map((m) => m[1]).sort().join(',');

const leftover: string[] = [];
const mismatch: string[] = [];
for (const [zh, text] of Object.entries(messages)) {
  if (HAN.test(text) && zh !== '繁體中文') leftover.push(`${zh} → ${text}`);
  if (placeholders(zh) !== placeholders(text)) mismatch.push(`${zh} → ${text}`);
}
assert.deepEqual(leftover, [], `譯文殘留中文：\n${leftover.join('\n')}`);
assert.deepEqual(mismatch, [], `佔位符對不上：\n${mismatch.join('\n')}`);

const t = englishTranslator(messages);
const sources: string[] = [];
const add = (...xs: (string | undefined)[]) => { for (const x of xs) if (x) sources.push(x); };
for (const f of Object.values(FORMS)) add(f.name, f.desc);
for (const a of Object.values(ABILITIES)) add(a.name, a.desc);
for (const s of Object.values(SKILLS)) add(s.name, s.desc);
for (const b of Object.values(BOONS)) add(b.name, typeof b.desc === 'string' ? b.desc : undefined);
for (const x of [...Object.values(BOON_STYLE), ...Object.values(BOON_TIER), ...Object.values(LURES), ...Object.values(HELD), ...Object.values(FIELDS), ...Object.values(DOMAINS), ...Object.values(ELEM), ...Object.values(RARITY)]) add(x.name, (x as { desc?: string }).desc);
for (const z of Object.values(ZONES)) add(z.name);
add(...Object.values(STATUS_NAME));

const missing = [...new Set(sources)].filter((s) => HAN.test(t(s)));
assert.deepEqual(missing, [], `英文模式翻不出來：\n${missing.join('\n')}`);
// 戰鬥訊息和事件結果多半由變數拼成，只查翻譯表抓不到漏翻，所以實際跑一遍。
const spoken = new Set<string>();
const forms = Object.keys(FORMS), skills = Object.keys(SKILLS), helds = Object.keys(HELD);
for (const domain of ['forest', 'void', 'core', undefined] as const) for (let i = 0; i < 300; i++) {
  const r = makeRng(i * 13 + 1), pick = <T,>(xs: T[]) => xs[Math.floor(next(r) * xs.length)] ?? xs[0];
  const mon = () => { const m = makeMon(pick(forms), 5 + (i % 45)); if (next(r) < 0.5) m.held = pick(helds) as typeof m.held; m.skills = m.skills.map((s) => next(r) < 0.6 ? pick(skills) : s); return m; };
  const s = createBattle(makeRng(i), { team: [mon(), mon(), mon()], name: 'A' }, { team: [mon(), mon()], name: 'B' }, i % 2 === 0, domain);
  for (let turn = 0; !s.over && turn < 60; turn++) {
    const out = resolveTurn(s, [next(r) < 0.5 ? { type: 'skill', slot: Math.floor(next(r) * 4) } : aiChoose(s, 0), aiChoose(s, 1)]);
    for (const side of [0, 1] as const) if (s.needSwitch[side] && !s.over) out.push(...forcedSwitch(s, side, aiForcedSwitch(s, side)));
    for (const e of out) if ('text' in e && typeof e.text === 'string') spoken.add(e.text);
  }
}
for (const event of EVENTS) for (const option of event.options) for (let k = 0; k < 40; k++) {
  const run = newRun(makeMon('thunderfang', 20));
  run.rng = makeRng(k * 31 + 5); run.shells = 500; run.catchBait = 5;
  run.party = ['thunderfang', 'gull1', 'cinder_phoenix', 'jelly2', 'worldtree_2'].map((f) => makeMon(f, 18));
  run.party[0].bond = 5;
  for (const id of Object.keys(run.items) as (keyof typeof run.items)[]) run.items[id] = 3;
  spoken.add(event.title).add(event.text).add(option.label);
  if (option.hint) spoken.add(option.hint);
  const result = option.act(run) as unknown;
  if (typeof result === 'string') spoken.add(result);
  else if (result && typeof result === 'object' && 'text' in result) spoken.add(String(result.text));
}
for (const b of [...Object.values(BOONS), ...Object.values(HELD)]) spoken.add(`獲得「${b.name}」：${b.desc}`).add(`${b.name}・${b.desc}`);
const untranslated = [...spoken].filter((s) => HAN.test(t(s)));
assert.deepEqual(untranslated.slice(0, 30), [], `戰鬥或事件文字沒翻完整（共 ${untranslated.length} 句）`);
console.log(`戰鬥與事件文字 ${spoken.size} 句`);
console.log(`en.json ${Object.keys(messages).length} 條、遊戲資料 ${new Set(sources).size} 條`);
console.log('英文翻譯檢查全部通過');

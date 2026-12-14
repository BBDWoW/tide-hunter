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
import { STATUS_NAME } from '../../src/game/battle';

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
console.log(`en.json ${Object.keys(messages).length} 條、遊戲資料 ${new Set(sources).size} 條`);
console.log('英文翻譯檢查全部通過');

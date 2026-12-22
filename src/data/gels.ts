// 六族的學習表與招式按海域排列。完全體大招使用大招能量條，不進入學習表。
import type { Form } from './creatures';
import type { Skill } from './skills';

export const gelForms: Form[] = [];
export const gelMoves: Skill[] = [];
export const gelSpecial = new Map<string, string>();
export const gelFx = new Map<string, string>();
export const gelHints: Record<string, string> = {};

// 熔岩裂谷
gelForms.push(
  { id: 'yan1', name: '焰', family: 'yan', stage: 1, rarity: 'S', category: '海怪', elems: ['fire'], sprite: 'yan1', pal: 'tide',
    base: { hp: 61, atk: 66, def: 42, spd: 51 }, ability: 'undyingFlame',
    learn: [[1, 'ember'], [1, 'yan_1'], [6, 'scorch']], evolve: [{ to: 'yan2', level: 14 }],
    desc: '浪一退，黑沙裡便冒出一團會打噴嚏的火。' },
  { id: 'yan2', name: '焰熔', family: 'yan', stage: 2, rarity: 'S', category: '海怪', elems: ['fire'], sprite: 'yan2', pal: 'tide',
    base: { hp: 81, atk: 88, def: 55, spd: 65 }, ability: 'undyingFlame',
    learn: [[14, 'yan_2'], [16, 'heatup']], evolve: [{ to: 'yan3', level: 19 }],
    desc: '受驚時會把自己裹在冷卻的熔殼裡。' },
  { id: 'yan3', name: '焰赫羅', family: 'yan', stage: 3, rarity: 'S', category: '海怪', elems: ['fire'], sprite: 'yan3', pal: 'tide',
    base: { hp: 104, atk: 114, def: 69, spd: 81 }, ability: 'undyingFlame',
    learn: [[19, 'yan_3'], [21, 'lavafloor']],
    desc: '海水灌進裂谷的瞬間，三道火柱在牠頭上合成王冠。' },
);
gelMoves.push(
  { id: 'yan_1', name: '焰泡', elem: 'fire', power: 45, cost: 1, acc: 100, anim: 'beam',
    fx: { status: { id: 'burn', chance: .8 } }, desc: '80% 機率使對手灼傷。' },
  { id: 'yan_2', name: '引火', elem: 'fire', power: 0, cost: 2, acc: 100, anim: 'beam',
    desc: '對手灼傷時才能使用。立即觸發一次灼傷傷害，並使其灼傷傷害再增加 50%，最多增加 100%。' },
  { id: 'yan_3', name: '焚心', elem: 'fire', power: 85, cost: 3, acc: 100, anim: 'beam',
    desc: '對手灼傷時，額外觸發兩次灼傷傷害，不消耗剩餘回合。' },
  { id: 'yan_special', name: '永劫之火', elem: 'fire', power: 0, cost: 0, acc: 100, anim: 'beam',
    desc: '每場限用一次，施放時本場生命上限降低原始值的 10%。必定命中，將對手的灼傷轉為「永燃」：不會自然消退，換下場也不解除，灼傷傷害再增加 100%。' },
);
gelSpecial.set('yan3', 'yan_special');
gelHints.yan3 = '先使對手灼傷，再以引火和焚心引爆。';
gelFx.set('yan_1', 'ember');
gelFx.set('yan_2', 'scorch');
gelFx.set('yan_3', 'blaze');
gelFx.set('yan_special', 'everblaze');

// 電子海域
gelForms.push(
  { id: 'xin1', name: '芯', family: 'xin', stage: 1, rarity: 'S', category: '海怪', elems: ['data'], sprite: 'xin1', pal: 'tide',
    base: { hp: 61, atk: 62, def: 46, spd: 51 }, ability: 'malware',
    learn: [[1, 'bitshot'], [1, 'xin_1'], [6, 'scanlock']], evolve: [{ to: 'xin2', level: 19 }],
    desc: '天線收到訊息時，眼睛會閃兩下。' },
  { id: 'xin2', name: '芯碼', family: 'xin', stage: 2, rarity: 'S', category: '海怪', elems: ['data'], sprite: 'xin2', pal: 'tide',
    base: { hp: 79, atk: 82, def: 61, spd: 66 }, ability: 'malware',
    learn: [[19, 'xin_2'], [21, 'glitchwave']], evolve: [{ to: 'xin3', level: 24 }],
    desc: '會偷偷拷貝船長的口哨聲，存進方塊裡。' },
  { id: 'xin3', name: '芯洛斯', family: 'xin', stage: 3, rarity: 'S', category: '海怪', elems: ['data'], sprite: 'xin3', pal: 'tide',
    base: { hp: 102, atk: 105, def: 78, spd: 85 }, ability: 'malware',
    learn: [[24, 'xin_3'], [26, 'datagrid']],
    desc: '所有方塊對齊時，牠能聽見整片海的訊號。' },
);
gelMoves.push(
  { id: 'xin_1', name: '亂碼泡', elem: 'data', power: 60, cost: 1, acc: 100, anim: 'beam',
    fx: { status: { id: 'glitch', chance: .8 } }, desc: '80% 機率造成資料錯亂。若已錯亂，延長 1 回合，最多 5 回合。' },
  { id: 'xin_2', name: '訊號截取', elem: 'data', power: 80, cost: 2, acc: 100, anim: 'beam',
    fx: { steal: 1 }, desc: '偷取 1 能量。對手錯亂時改偷 2，崩解時另回復自身最大生命 15%。' },
  { id: 'xin_3', name: '斷碼洪流', elem: 'data', power: 90, cost: 3, acc: 100, anim: 'beam',
    desc: '對手錯亂時，依累計自擊 0／1／2 次，威力為 140／160／180。崩解時威力 210。' },
  { id: 'xin_special', name: '終焉病毒', elem: 'data', power: 0, cost: 0, acc: 100, anim: 'beam',
    desc: '每次施放，本場生命上限降低原始值的 10%。不造成傷害。使對手資料錯亂 5 回合，前 3 回合自擊機率提高至 60%。這次錯亂引發的崩解持續 2 回合。崩解期間無法施放。' },
);
gelSpecial.set('xin3', 'xin_special');
gelHints.xin3 = '先使對手資料錯亂，再用斷碼洪流追擊。';
gelFx.set('xin_1', 'bitshot');
gelFx.set('xin_2', 'crash');
gelFx.set('xin_3', 'datastorm');
gelFx.set('xin_special', 'datastorm');

// 深淵
gelForms.push(
  { id: 'you1', name: '幽', family: 'you', stage: 1, rarity: 'S', category: '海怪', elems: ['dark'], sprite: 'you1', pal: 'tide',
    base: { hp: 78, atk: 49, def: 58, spd: 35 }, ability: 'netherGaze',
    learn: [[1, 'darkbite'], [1, 'you_1'], [6, 'inkshot']], evolve: [{ to: 'you2', level: 19 }],
    desc: '海雪會停在牠的小燈上，像一層薄糖。' },
  { id: 'you2', name: '幽燈', family: 'you', stage: 2, rarity: 'S', category: '海怪', elems: ['dark'], sprite: 'you2', pal: 'tide',
    base: { hp: 101, atk: 65, def: 74, spd: 46 }, ability: 'netherGaze',
    learn: [[19, 'you_2'], [21, 'soulsip']], evolve: [{ to: 'you3', level: 24 }],
    desc: '牠提著燈，替迷路的小魚照出一條路。' },
  { id: 'you3', name: '幽冥淵', family: 'you', stage: 3, rarity: 'S', category: '海怪', elems: ['dark'], sprite: 'you3', pal: 'tide',
    base: { hp: 131, atk: 88, def: 96, spd: 57 }, ability: 'netherGaze',
    learn: [[24, 'you_3'], [26, 'abyssveil']],
    desc: '熄燈後，鰭上的綠光會排成一張巨口。' },
);
gelMoves.push(
  { id: 'you_1', name: '幽燈閃', elem: 'dark', power: 45, cost: 1, acc: 100, anim: 'beam',
    fx: { status: { id: 'blind', chance: .6 } }, desc: '60% 機率使對手致盲。若已致盲，延長 1 回合，最多 5 回合。' },
  { id: 'you_2', name: '沉海咬', elem: 'dark', power: 65, cost: 2, acc: 100, anim: 'beam',
    fx: { stat: { key: 'spd', delta: -1, self: false } }, desc: '命中後對手速度降低 1 階。對手致盲時，攻擊也降低 1 階。' },
  { id: 'you_3', name: '幽淵吞噬', elem: 'dark', power: 90, cost: 3, acc: 100, anim: 'beam',
    fx: { drain: .5 }, desc: '回復實際傷害的 50%。對手致盲時改為 100%。' },
  { id: 'you_special', name: '引魂燈', elem: 'dark', power: 0, cost: 0, acc: 100, anim: 'beam',
    desc: '每次施放，本場生命上限降低原始值的 10%。不造成傷害。使對手致盲 3 回合，並連續 3 回合吸取對手最大生命 8%。期間對手的攻擊每落空一次，再吸取 5%。護盾可抵擋。' },
);
gelSpecial.set('you3', 'you_special');
gelHints.you3 = '先使對手致盲，再以幽淵吞噬吸血。';
gelFx.set('you_1', 'inkshot');
gelFx.set('you_2', 'darkbite');
gelFx.set('you_3', 'abyssmaw');
gelFx.set('you_special', 'soulsip');

// 聖林域
gelForms.push(
  { id: 'ya1', name: '芽', family: 'ya', stage: 1, rarity: 'S', category: '海怪', elems: ['grass'], sprite: 'ya1', pal: 'tide',
    base: { hp: 86, atk: 45, def: 62, spd: 27 }, ability: 'lifeCycle',
    learn: [[1, 'leafblade'], [1, 'ya_1'], [6, 'vinebind']], evolve: [{ to: 'ya2', level: 14 }],
    desc: '睡著後，頭頂的小葉子還會朝著太陽轉。' },
  { id: 'ya2', name: '芽芙', family: 'ya', stage: 2, rarity: 'S', category: '海怪', elems: ['grass'], sprite: 'ya2', pal: 'tide',
    base: { hp: 112, atk: 58, def: 81, spd: 35 }, ability: 'lifeCycle',
    learn: [[14, 'ya_2'], [16, 'sporecloud']], evolve: [{ to: 'ya3', level: 20 }],
    desc: '清晨凝在花蕊裡的露水，嚐起來像蜂蜜。' },
  { id: 'ya3', name: '芽芙蘿', family: 'ya', stage: 3, rarity: 'S', category: '海怪', elems: ['grass'], sprite: 'ya3', pal: 'tide',
    base: { hp: 145, atk: 75, def: 105, spd: 45 }, ability: 'lifeCycle',
    learn: [[20, 'ya_3'], [22, 'sacredgrove']],
    desc: '每次花冠盛開，都會有一小片森林沿著潮水漂走。' },
);
gelMoves.push(
  { id: 'ya_1', name: '寄生芽刺', elem: 'grass', power: 45, cost: 1, acc: 100, anim: 'beam',
    desc: '60% 機率寄生對手 3 回合，每回合吸取其最大生命 3%，護盾可抵擋。再次寄生時延長 1 回合，最多 5 回合。' },
  { id: 'ya_2', name: '花髓汲取', elem: 'grass', power: 65, cost: 2, acc: 100, anim: 'beam',
    fx: { drain: .6 }, desc: '回復實際傷害的 60%。對手被寄生時改為 100%。' },
  { id: 'ya_3', name: '荊花綻放', elem: 'grass', power: 85, cost: 3, acc: 100, anim: 'beam',
    desc: '命中時消耗所有生命精華，額外造成等量的固定傷害，護盾可抵擋。生命精華全滿時，對手防禦再降低 2 階。' },
  { id: 'ya_special', name: '萬物復甦', elem: 'grass', power: 0, cost: 0, acc: 100, anim: 'buff',
    desc: '每次施放，本場生命上限降低原始值的 10%。立即回復最大生命的 30%，展開「萬物復甦」場地 4 回合。' },
);
gelSpecial.set('ya3', 'ya_special');
gelHints.ya3 = '用寄生和汲取存滿生命精華，再以荊花綻放爆發。';
gelFx.set('ya_1', 'leafblade');
gelFx.set('ya_2', 'drainvine');
gelFx.set('ya_3', 'thornburst');
gelFx.set('ya_special', 'photosynth');

// 無稽區
gelForms.push(
  { id: 'huan1', name: '幻', family: 'huan', stage: 1, rarity: 'S', category: '海怪', elems: ['dark'], sprite: 'huan1', pal: 'tide',
    base: { hp: 54, atk: 62, def: 42, spd: 62 }, ability: 'phantomVeil',
    learn: [[1, 'darkbite'], [1, 'huan_1'], [6, 'inkshot']], evolve: [{ to: 'huan2', level: 14 }],
    desc: '牠還沒動，影子就先跳進了海裡。' },
  { id: 'huan2', name: '幻瞳', family: 'huan', stage: 2, rarity: 'S', category: '海怪', elems: ['dark'], sprite: 'huan2', pal: 'tide',
    base: { hp: 72, atk: 81, def: 56, spd: 81 }, ability: 'phantomVeil',
    learn: [[14, 'huan_2'], [16, 'opportunist']], evolve: [{ to: 'huan3', level: 20 }],
    desc: '額上的眼睛只在另外兩隻眼睛閉上時做夢。' },
  { id: 'huan3', name: '幻夜魘', family: 'huan', stage: 3, rarity: 'S', category: '海怪', elems: ['dark'], sprite: 'huan3', pal: 'tide',
    base: { hp: 92, atk: 105, def: 71, spd: 104 }, ability: 'phantomVeil',
    learn: [[20, 'huan_3'], [22, 'seafog']],
    desc: '據說盯著金瞳看太久，就會在自己的夢裡迷路。' },
);
gelMoves.push(
  { id: 'huan_1', name: '影步', elem: 'dark', power: 45, cost: 1, acc: 100, anim: 'beam',
    fx: { priority: 1 }, desc: '先制出擊。命中後 30% 機率產生 1 個幻影。' },
  { id: 'huan_2', name: '幻刃', elem: 'dark', power: 65, cost: 2, acc: 100, anim: 'beam',
    fx: { shieldMult: 2 }, desc: '對普通護盾造成雙倍傷害。命中後 2 回合內，幻影的反擊提高到 12%。' },
  { id: 'huan_3', name: '夜魘撕裂', elem: 'dark', power: 90, cost: 3, acc: 100, anim: 'beam',
    desc: '命中時引爆所有幻影，每個讓傷害提高 25%。落空不消耗。' },
  { id: 'huan_special', name: '幻瞳開眼', elem: 'dark', power: 0, cost: 0, acc: 100, anim: 'buff',
    desc: '每次施放，本場生命上限降低原始值的 10%。補滿 3 個幻影，展開幻境 3 回合。期間每回合多補 1 個幻影，幻影也能擋下大招。' },
);
gelSpecial.set('huan3', 'huan_special');
gelHints.huan3 = '用影步補幻影、幻刃強化反擊，再以夜魘撕裂引爆。';
gelFx.set('huan_1', 'shadowsneak');
gelFx.set('huan_2', 'bonerend');
gelFx.set('huan_3', 'engulf');
gelFx.set('huan_special', 'focus');

// 域核區域
gelForms.push(
  { id: 'hu1', name: '弧', family: 'hu', stage: 1, rarity: 'S', category: '海怪', elems: ['elec'], sprite: 'hu1', pal: 'tide',
    base: { hp: 60, atk: 56, def: 55, spd: 49 }, ability: 'chargeChain',
    learn: [[1, 'zap'], [1, 'hu_1'], [6, 'flash']], evolve: [{ to: 'hu2', level: 14 }],
    desc: '頭頂的小光圈總比浪花早半拍升起。' },
  { id: 'hu2', name: '弧輪', family: 'hu', stage: 2, rarity: 'S', category: '海怪', elems: ['elec'], sprite: 'hu2', pal: 'tide',
    base: { hp: 78, atk: 73, def: 72, spd: 65 }, ability: 'chargeChain',
    learn: [[14, 'hu_2'], [16, 'paralywave']], evolve: [{ to: 'hu3', level: 20 }],
    desc: '兩顆帶電的晶核沿著環軌追逐，永遠差半圈。' },
  { id: 'hu3', name: '弧天樞', family: 'hu', stage: 3, rarity: 'S', category: '海怪', elems: ['elec'], sprite: 'hu3', pal: 'tide',
    base: { hp: 101, atk: 97, def: 90, spd: 84 }, ability: 'chargeChain',
    learn: [[20, 'hu_3'], [22, 'thunderstorm']],
    desc: '天樞轉到正上方時，連遠處的羅盤都會指向牠。' },
);
gelMoves.push(
  { id: 'hu_1', name: '星弧脈衝', elem: 'elec', power: 45, cost: 1, acc: 100, anim: 'beam',
    desc: '命中後 70% 機率多疊 1 層電荷。' },
  { id: 'hu_2', name: '環軌放電', elem: 'elec', power: 60, cost: 2, acc: 100, anim: 'beam',
    fx: { steal: 1 }, desc: '偷走對手 1 點能量，對手麻痺時改偷 2 點。' },
  { id: 'hu_3', name: '天樞落雷', elem: 'elec', power: 90, cost: 3, acc: 100, anim: 'beam',
    fx: { chain: { id: 'para', mult: 1.4 } }, desc: '對手麻痺時傷害提高 40%，電流還會跳到對手一隻後備夥伴，造成其最大生命 8% 的傷害（最少留 1 HP）。' },
  { id: 'hu_special', name: '雙環共振', elem: 'elec', power: 0, cost: 0, acc: 100, anim: 'buff',
    desc: '每次施放，本場生命上限降低原始值的 10%。立即讓對手放電一次，展開「共振電場」3 回合。' },
);
gelSpecial.set('hu3', 'hu_special');
gelHints.hu3 = '用星弧脈衝疊滿電荷放電，趁對手麻痺接上天樞落雷。';
gelFx.set('hu_1', 'zap');
gelFx.set('hu_2', 'conduct');
gelFx.set('hu_3', 'thunder');
gelFx.set('hu_special', 'thunder');

gelSpecial.set('mi3', 'mi_release');
gelSpecial.set('bing3', 'bing_zero');
export const gelSpecialIds = new Set(gelSpecial.values());

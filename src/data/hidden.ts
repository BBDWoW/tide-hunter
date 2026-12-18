export const seas = {
  ruins: { name:'沉沒古城', source:'drowned_bell_lord', form:'verdigris_bell', title:'銅潮鳴鐘', hue:-75, theme:'forest', line:'鐘樓沉在水下。拉一下這條長滿青苔的繩子，或許還有人應門。', action:'敲響古鐘' },
  sky: { name:'天空之海', source:'aurorawhale', form:'dawn_whale', title:'朝霞雲鯨', hue:105, theme:'ice', line:'瀑布逆流而上。一聲長鳴從雲層背後傳來，像在等你回應。', action:'吹響船笛' },
  bones: { name:'巨獸墓場', source:'cinderbone', form:'jade_eel', title:'青磷骨鰻', hue:125, theme:'lava', line:'巨大的肋骨間，最後一盞骨燈快熄了。海底有什麼在焦急地撞著船。', action:'點亮骨燈' },
  dark: { name:'無光深淵', source:'abyss_eye', form:'red_pupil', title:'緋瞳夜神', hue:116, theme:'abyss', line:'每當船燈閃爍，遠處總有一道紅光跟著眨眼。', action:'熄滅船燈' },
  time: { name:'時間裂縫', source:'zero_dragon', form:'hour_dragon', title:'流金時龍', hue:-145, theme:'cyber', line:'懷錶停在明天。錶蓋內側，刻著你尚未寫下的名字。', action:'回撥指針' },
} as const;
export type Sea = keyof typeof seas;
export const mutations = {
  rage: ['狂暴','半血時攻擊提升三階','赤潮獠牙'],
  crystal: ['結晶','每三回合生成一成生命的護盾','稜光晶簇'],
  drain: ['深淵','每兩回合吸取一點能量','深海墨珠'],
  twin: ['雙生','本體倒下後分身接戰','雙生鱗片'],
  ancient: ['古代','每三回合優先施放遠古潮鳴','遠古刻板'],
} as const;
export type Mutation = keyof typeof mutations;

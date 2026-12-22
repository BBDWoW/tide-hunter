import { useState } from 'preact/hooks';
import { FORMS, recolorOf } from '../data/creatures';
import type { Meta } from '../game/meta';
import { totalStation, type Dex, type RunState } from '../game/run';
import { t } from '../i18n/language';
import { ensureSprite } from '../render/art';
import { drawSprite, spriteSize, PAL } from '../render/pixel';
import { drawSea, fisherCanvas } from '../render/scene';
import { Sprite } from './components';

export function Album({ meta, dex }: { meta: Meta; dex: Dex }) {
  const variants = new Set([...(dex.variants ?? []), ...meta.bay.filter(b => b.mutant).map(b => b.form)]);
  const favorite = meta.bay.find(b => b.id === meta.favorite);
  return <details class="album">
    <summary class="chip-btn">收藏與通關隊伍</summary>
    {favorite && <div class="album-row"><span class="small">最愛夥伴</span><Sprite form={favorite.form} size={48} mutant={favorite.mutant}/><b>{FORMS[favorite.form].name}</b></div>}
    {meta.lastCrew && <div class="album-row"><span class="small">上次通關</span>{meta.lastCrew.map(m => <Sprite form={m.form} size={48} mutant={m.mutant}/>)}</div>}
    <p class="small">異色收藏　{variants.size}</p>
    <div class="album-variants">{[...variants].filter(id => FORMS[id]).map(form =>
      <span class="small"><Sprite form={form} size={52} mutant/>{FORMS[form].name}</span>)}</div>
  </details>;
}

async function postcard(run: RunState) {
  await Promise.all(run.party.map(m => ensureSprite(FORMS[m.form].sprite, m.mutant)));
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 960;
  const c = canvas.getContext('2d')!;
  c.scale(5, 5);
  c.imageSmoothingEnabled = false;
  drawSea(c, 2, 'sunset');
  c.fillStyle = '#251f49';
  c.fillRect(0, 136, 256, 56);
  c.fillStyle = '#efbb83';
  c.fillRect(0, 133, 256, 3);
  c.drawImage(fisherCanvas(false), 117, 62, 22, 32);
  const size = Math.min(56, Math.floor(244 / run.party.length));
  run.party.forEach((m, i) => {
    const f = FORMS[m.form];
    const x = 128 + (i - run.party.length / 2) * size;
    drawSprite(c, f.sprite, PAL[f.pal], x, 134 - size, {
      scale: size / spriteSize(f.sprite), flip: x > 128, recolor: recolorOf(m.form, m.mutant),
    });
  });
  c.textAlign = 'center';
  c.fillStyle = '#fff3ca';
  c.font = 'bold 15px sans-serif';
  c.fillText(t('潮汐獵手'), 128, 24);
  c.font = 'bold 10px sans-serif';
  c.fillText(t(run.finale === 'won' ? '日月之巔' : run.settlement?.win ? '三海凱旋' : '航海紀念'), 128, 155);
  c.font = '8px sans-serif';
  c.fillText([t('航站') + ' ' + totalStation(run), t('勝場') + ' ' + run.battlesWon, t('收服') + ' ' + run.caught].join('   •   '), 128, 171);
  c.font = '6px monospace';
  c.fillStyle = '#9fe6e2';
  c.fillText('T I D E   H U N T E R    /    ' + run.seed, 128, 185);
  return canvas.toDataURL('image/png');
}

export function VoyageHighlights({ run }: { run: RunState }) {
  const [image, setImage] = useState('');
  const [failed, setFailed] = useState(false);
  const mvp = Object.values(run.book?.crew ?? {}).sort((a,b) => b.damage - a.damage || b.battles - a.battles)[0];
  return <details class="album">
    <summary class="chip-btn" onClick={() => {
      if (!image) postcard(run).then(setImage).catch(() => setFailed(true));
    }}>航程亮點與紀念照</summary>
    {mvp && <div class="row-gap"><Sprite form={mvp.form} size={52}/>
      <b>MVP　{FORMS[mvp.form].name}</b><span>出戰　{mvp.battles}</span><span>最高單次傷害　{run.book?.best}</span></div>}
    {image && <a download="Tide-Hunter.png" href={image}><img width="480" src={image} alt="航海紀念"/><span class="chip-btn">下載紀念照</span></a>}
    {failed && !image && <p>圖片載入失敗，請重新展開。</p>}
  </details>;
}

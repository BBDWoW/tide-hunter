import {seas, type Sea} from '../data/hidden';
import {hiddenSea} from '../render/hiddenSea';
import { useEffect, useRef } from 'preact/hooks';
import { STARTERS } from '../data/creatures';
import { ancestryOf } from '../game/creature';
import { ZONES, type ThemeName } from '../game/run';
import { paintGround, paintSeascape } from '../render/seascape';
import { Sprite } from './components';

const observations: Record<ThemeName, string> = {
  day: '退潮時，跟著礁石間的碎浪找找看。',
  ice: '浮冰裂開的聲音，常蓋過水下的動靜。',
  lava: '看見一串氣泡，就知道暖流經過了。',
  forest: '樹根探入水裡，遮住了正午的陽光。',
  void: '倒影有時會比本尊先游過去。',
  core: '留意圓環，每轉一圈，水色就換一次。',
  cyber: '海面的光格會留下短短的游動軌跡。',
  abyss: '在深處，閃光可能是另一隻潮靈的招呼。',
};

export function HabitatPlate({ form }: { form: string }) {
  const background = useRef<HTMLCanvasElement>(null);
  const line = ancestryOf(form);
  const sea=(Object.keys(seas) as Sea[]).find(id=>seas[id].form===form);
  const zone = sea ? seas[sea] : STARTERS.includes(line[0].id) ? ZONES.shallows : Object.values(ZONES).find(z => line.some(f => z.pool.includes(f.id) || z.boss === f.id));
  useEffect(() => {
    if (!zone || !background.current) return;
    const c = background.current.getContext('2d')!;
    if(sea) hiddenSea(c,sea,0,0);
    else paintSeascape(c, 0, zone.theme, 0);
    paintGround(c, 128, 118, 55, zone.theme);
  }, [zone,sea]);
  if (!zone) return <Sprite form={form} size={144} />;
  return <>
    <div style={{ width: '100%', position: 'relative', display: 'grid', placeItems: 'center', overflow: 'hidden', padding: '5px 0 12px' }}>
      <canvas aria-hidden="true" ref={background} width="256" height="144"
        style={{ position: 'absolute', width: '100%', height: '100%', imageRendering: 'pixelated' }} />
      <div style={{ position: 'relative', maxWidth: '100%', lineHeight: 0 }}><Sprite form={form} size={144} /></div>
    </div>
    <small><b>{zone.name}</b>　{!sea && observations[zone.theme]}</small>
  </>;
}

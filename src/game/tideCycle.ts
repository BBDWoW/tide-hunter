// 自然潮汐隨回合推進，與技能場地、領域及航程難度無關。
export const tides = [
  { name: '平潮', note: '無加成', color: '#a6d9fb' },
  { name: '漲潮', note: '能量 +1', color: '#72efdc' },
  { name: '滿潮', note: '傷害 +15%', color: '#ffde85' },
  { name: '退潮', note: '治療 −25%', color: '#dfaaff' },
] as const;
export function tideAt(turn: number) {
  const elapsed = Math.max(0, turn - 1);
  const i = Math.floor(elapsed / 3) % tides.length;
  return { ...tides[i], next: tides[(i+1)%tides.length].name, left: 3 - elapsed%3 };
}

// 幻影替身：幻影依序站在本體的後方、前方、後上方，輕輕飄動。幻境裡會更清楚。
const SPOTS = [[-17, -3], [17, -5], [0, -15]] as const;

export function phantomPose(k: number, t: number, flip: boolean, mirage: boolean) {
  const [x, y] = SPOTS[k];
  return {
    x: Math.round((flip ? -x : x) + Math.sin(t * 1.4 + k * 2.1) * 2),
    y: Math.round(y + Math.cos(t * 1.1 + k * 1.7) * 1.5),
    alpha: (mirage ? .5 : .36) + Math.sin(t * 2.2 + k * 1.9) * .06,
    tint: mirage ? '#f08cff' : '#8b6cff',
  };
}

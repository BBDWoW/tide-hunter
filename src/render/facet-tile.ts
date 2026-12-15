// 多邊形以像素中心取樣，只在第一次使用時掃描；縮放後仍保留硬邊。
// 大招多邊形沿用原本尺寸，邊緣多取一倍樣本，縮放仍只使用素材色。
export function ultimateTile(width: number, height: number, faces: Parameters<typeof facetTile>[2]) {
  return facetTile(width, height, faces, 2);
}

export function facetTile(width: number, height: number, faces: [color: string, vertices: [x: number, y: number][]][], density = 1) {
  return cachedTile(width, height, paint => {
    for (const [color, vertices] of faces) {
      paint.fillStyle = color;
      for (let row = 0; row < height * density; row++) {
        const y = (row + .5) / density;
        const crossings: number[] = [];
        for (let i = 0; i < vertices.length; i++) {
          const [ax, ay] = vertices[i], [bx, by] = vertices[(i + 1) % vertices.length];
          if ((ay > y) !== (by > y)) crossings.push(ax + (bx - ax) * (y - ay) / (by - ay));
        }
        crossings.sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) {
          const left = Math.ceil(crossings[i] * density - .5);
          paint.fillRect(left, row, Math.ceil(crossings[i + 1] * density - .5) - left, 1);
        }
      }
    }
  }, density);
}

export function cachedTile(width: number, height: number, draw: (paint: CanvasRenderingContext2D) => void, density = 1) {
  let canvas: HTMLCanvasElement | undefined;
  return (ctx: CanvasRenderingContext2D, x: number, y: number, dir = 1, scale = 1) => {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = width * density;
      canvas.height = height * density;
      draw(canvas.getContext('2d')!);
    }
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(dir, 1);
    ctx.drawImage(canvas, -Math.floor(w / 2), -Math.floor(h / 2), w, h);
    ctx.restore();
  };
}

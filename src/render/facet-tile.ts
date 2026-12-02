// 多邊形以像素中心取樣，只在第一次使用時掃描；縮放後仍保留硬邊。
export function facetTile(width: number, height: number, faces: [color: string, vertices: [x: number, y: number][]][]) {
  return cachedTile(width, height, paint => {
    for (const [color, vertices] of faces) {
      paint.fillStyle = color;
      for (let row = 0; row < height; row++) {
        const y = row + .5;
        const crossings: number[] = [];
        for (let i = 0; i < vertices.length; i++) {
          const [ax, ay] = vertices[i], [bx, by] = vertices[(i + 1) % vertices.length];
          if ((ay > y) !== (by > y)) crossings.push(ax + (bx - ax) * (y - ay) / (by - ay));
        }
        crossings.sort((a, b) => a - b);
        for (let i = 0; i + 1 < crossings.length; i += 2) {
          const left = Math.ceil(crossings[i] - .5);
          paint.fillRect(left, row, Math.ceil(crossings[i + 1] - .5) - left, 1);
        }
      }
    }
  });
}

export function cachedTile(width: number, height: number, draw: (paint: CanvasRenderingContext2D) => void) {
  let canvas: HTMLCanvasElement | undefined;
  return (ctx: CanvasRenderingContext2D, x: number, y: number, dir = 1, scale = 1) => {
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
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

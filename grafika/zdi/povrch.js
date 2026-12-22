(() => {
  "use strict";
  const chance = Object.freeze({wood:0.80, seam:0.35, bare:0.10, blocked:0});
  const cache = new Map();

  function unpack(encoded, size) {
    const source = atob(encoded);
    const bytes = new Uint8Array(size);
    let cursor = 0, out = 0;
    while (cursor < source.length) {
      const marker = source.charCodeAt(cursor++);
      const count = (marker & 127) + 1;
      if (marker & 128) {
        bytes.fill(source.charCodeAt(cursor++), out, out + count);
        out += count;
      } else {
        for (let i = 0; i < count; i++) bytes[out++] = source.charCodeAt(cursor++);
      }
    }
    if (out !== size) throw new Error("Neplatný rozměr masky zdi.");
    return bytes;
  }

  function get(level) {
    if (cache.has(level)) return cache.get(level);
    const [width, height, ...encoded] = window.RevaMaskyZdi[level];
    const stride = Math.ceil(width / 8);
    const [wood, seams, forbidden] = encoded.map(layer => unpack(layer, stride * height));
    function blocked(x, y) {
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || x >= width || y < 0) return true;
      if (y >= height) return false; // The ground line belongs to the roots.
      return !!(forbidden[y * stride + (x >> 3)] & (128 >> (x & 7)));
    }
    function at(x, y) {
      x = Math.floor(x); y = Math.floor(y);
      if (blocked(x,y) || y >= height) return "blocked";
      const i = y * stride + (x >> 3), bit = 128 >> (x & 7);
      if (wood[i] & bit) return "wood";
      return seams[i] & bit ? "seam" : "bare";
    }

    // Visit every cell crossed by a segment, including the sides of exact corner crossings.
    function clear(a, b) {
      let x = Math.floor(a.x), y = Math.floor(a.y);
      const endX = Math.floor(b.x), endY = Math.floor(b.y);
      if (blocked(x,y) || blocked(endX,endY)) return false;
      const dx = b.x-a.x, dy = b.y-a.y, sx = Math.sign(dx), sy = Math.sign(dy);
      const stepX = dx ? Math.abs(1/dx) : Infinity, stepY = dy ? Math.abs(1/dy) : Infinity;
      let tx = dx ? ((sx > 0 ? x+1 : x)-a.x)/dx : Infinity;
      let ty = dy ? ((sy > 0 ? y+1 : y)-a.y)/dy : Infinity;
      while (x !== endX || y !== endY) {
        const crossX = x !== endX && (y === endY || tx <= ty);
        const crossY = y !== endY && (x === endX || ty <= tx);
        if (crossX && crossY && (blocked(x+sx,y) || blocked(x,y+sy))) return false;
        if (crossX) { x += sx; tx += stepX; }
        if (crossY) { y += sy; ty += stepY; }
        if (blocked(x,y)) return false;
      }
      return true;
    }

    // A commanded tip hitting an opening can follow its rim. Search only on contact.
    function route(a, b) {
      const inside = (x,y) => x >= 5 && x <= width-5 && y >= 4 && y <= height-2;
      const start = Math.floor(a.y)*width+Math.floor(a.x), end = Math.floor(b.y)*width+Math.floor(b.x);
      if (!inside(Math.floor(a.x),Math.floor(a.y)) || !inside(Math.floor(b.x),Math.floor(b.y)) || blocked(b.x,b.y)) return null;
      const parent = new Int32Array(width*height).fill(-1);
      const queue = new Int32Array(parent.length);
      parent[start] = start; queue[0] = start;
      let head = 0, tail = 1;
      while (head < tail && parent[end] < 0) {
        const cell = queue[head++];
        for (const next of [cell-1,cell+1,cell-width,cell+width]) {
          const x = next % width, y = Math.floor(next/width);
          if (!inside(x,y) || parent[next] !== -1 || blocked(x,y)) continue;
          parent[next] = cell; queue[tail++] = next;
        }
      }
      if (parent[end] < 0) return null;
      const trail = [];
      for (let i = end; i !== start; i = parent[i]) trail.push({x:i%width+0.5,y:Math.floor(i/width)+0.5});
      const destination = {x:b.x,y:b.y};
      trail.reverse(); trail.push(destination);
      const turns = [];
      let from = a, last = a;
      for (const point of trail) {
        if (!clear(from,point)) { turns.push(last); from = last; }
        last = point;
      }
      turns.push(destination);
      return turns;
    }
    const present = {wood:wood.some(Boolean),seam:seams.some(Boolean),blocked:forbidden.some(Boolean)};
    const surface = {width,height,at,blocked,clear,route,present};
    cache.set(level,surface);
    return surface;
  }
  window.RevaPovrch = {get,chance};
})();

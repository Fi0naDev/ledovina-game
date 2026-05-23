export function aabbOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x &&
         a.y < b.y + b.h && a.y + a.h > b.y;
}

export function circleRectOverlap(cx, cy, cr, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX, dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

export function resolveWalls(entity, walls) {
  for (const w of walls) {
    if (!aabbOverlap(entity, w)) continue;
    const ol = (entity.x + entity.w) - w.x;
    const or_ = (w.x + w.w) - entity.x;
    const ot = (entity.y + entity.h) - w.y;
    const ob = (w.y + w.h) - entity.y;
    const min = Math.min(ol, or_, ot, ob);
    if      (min === ol)  entity.x = w.x - entity.w;
    else if (min === or_) entity.x = w.x + w.w;
    else if (min === ot)  entity.y = w.y - entity.h;
    else                  entity.y = w.y + w.h;
  }
}

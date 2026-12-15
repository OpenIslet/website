// One continuous glass tube. Width and radius are conserved/interpolated separately
// so neighbouring chambers stay connected as the focus moves.
export const count = 11;
export const focus = (selected: number | null) => Array.from({length: count}, (_, i) => Number(i === selected));
export const width = 1280;
export const pct = (x: number) => (x / width * 100).toFixed(4) + '%';
const n = (x: number) => +x.toFixed(2);

export function tube(weights: number[], renderedWidth = width) {
  const cy = 136;
  // The narrowest phones still get a distinct 24px target per station.
  const unit = Math.min(102, Math.max(86, 24.25 * width / renderedWidth));
  const available = width - 32 - count * unit;
  // With no selection, share the spare space equally. This also conserves
  // the tube's width if a new selection interrupts a return to the overview.
  const overview = 1 - weights.reduce((sum, w) => sum + w, 0);
  const growth = Math.min(1, Math.max(0, (750-renderedWidth)/300));
  let cursor = 16;
  const cells = weights.map((weight,i) => {
    const x = cursor;
    const w = unit + available * (weight + overview / count);
    cursor += w;
    const left = 39 + 6 * overview + 48 * (weight + (weights[i - 1] || 0));
    const right = 39 + 6 * overview + 48 * (weight + (weights[i + 1] || 0));
    const mid = 39 + 15 * overview + Math.min(86 + 36 * growth, (unit + available) * .42) * weight;
    // The full-height helix needs more clearance than the round illustrations.
    const scale = i === 3 ? .89 : 1;
    const size = scale * (76 + 24 * overview + (Math.min(276 + 78 * growth,(unit + available)*.92)-76) * weight);
    const ringHeight = right * 2 + 8;
    const ringWidth = 22 + (right - 39) * .45;
    return {
      x,w,left,right,mid,
      art: 'translate(' + n(x+w/2-size/2) + ' ' + n(cy-size/2) + ') scale(' + n(size/100) + ')',
      join: 'translate(' + n(x+w-ringWidth/2) + ' ' + n(cy-ringHeight/2) + ') scale(' + n(ringWidth/100) + ' ' + n(ringHeight/100) + ')',
    };
  });
  function contour(factor: number, reverse = false) {
    const y = (r: number) => n(cy + r*factor);
    const ordered = reverse ? [...cells].reverse() : cells;
    const first = ordered[0];
    let d = (reverse ? 'L' : 'M') + n(reverse ? first.x+first.w : first.x) + ' ' + y(reverse ? first.right : first.left);
    for (const c of ordered) {
      const left = reverse ? c.right : c.left;
      const right = reverse ? c.left : c.right;
      const x = (f: number) => n(c.x + (reverse ? 1-f : f)*c.w);
      d += 'C' + [x(.14),y(left),x(.19),y(c.mid),x(.42),y(c.mid)].join(' ');
      d += 'H' + x(.58);
      d += 'C' + [x(.81),y(c.mid),x(.86),y(right),x(1),y(right)].join(' ');
    }
    return d;
  }
  const paths = [
    contour(-1)+contour(1,true)+'Z',
    contour(-.96)+contour(.96),
    contour(-.90)+contour(.90),
    ...[.2,.4,.6,.8].map(f => contour(-f)+contour(f)),
  ];
  return { cells, paths };
}

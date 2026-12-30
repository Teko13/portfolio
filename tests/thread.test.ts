import { describe, expect, it } from 'vitest';
import { progress } from '@/components/ui/thread';

describe('le fil du menu', () => {
  const starts = [1000, 2000, 5000, 6000, 7000, 8000], end = 9000;
  it('part du dessin, fait le tour de chaque étape, et finit au bout', () => {
    expect(progress(0, starts, end)).toBe(-1); expect(progress(1000, starts, end)).toBe(0); expect(progress(2000, starts, end)).toBe(2);
    expect(progress(5000, starts, end)).toBe(4); expect(progress(9999, starts, end)).toBe(12);
    const inWork = progress(3500, starts, end); expect(inWork).toBeGreaterThan(2); expect(inWork).toBeLessThan(3);
  });
  it('avance toujours dans le même sens, sans saut', () => {
    let last = -1; for (let y = 0; y <= 9500; y += 5) { const u = progress(y, starts, end); expect(u).toBeGreaterThanOrEqual(last); expect(u - last).toBeLessThan(0.08); last = u; }
  });
});

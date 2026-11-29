import { describe, expect, it } from 'vitest';
import { TOPLAM_KONU, UNITELER } from '@/lib/yol';

describe('yol', () => {
  it('planla aynı: 13 ünite, 130 konu', () => {
    expect(UNITELER).toHaveLength(13);
    expect(TOPLAM_KONU).toBe(130);
  });

  it('üniteler 1den başlayıp sırayla numaralı, adresleri tekil', () => {
    expect(UNITELER.map((u) => u.no)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1));
    expect(new Set(UNITELER.map((u) => u.slug)).size).toBe(UNITELER.length);
    for (const u of UNITELER) expect(u.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
});

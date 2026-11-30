import { findOverlaps, outOfView, rectPolygon, resolveStates, type Shape } from '@root101/cekirdek';
import { describe, expect, it } from 'vitest';
import { abKutusu, katmanKutusu, KOK, MIN_X, MIN_Y, SAHNE as AGAC, UCGEN, YAPRAK_BOY, YAPRAK_Y, yaprakX } from '@/components/sahneler/AgacSahnesi.tsx';
import { LISTE, SAHNE as HARITA, YARICAP, YER } from '@/components/sahneler/HaritaSahnesi.tsx';
import { BOLGELER, KOMSULAR } from '@/lib/kisit';
import { YAZILMIS } from '@/lib/katalog';
import { DAL, YAPRAK } from '@/lib/oyun-agaci';

const ucgen = (x: number, y: number, asagi: boolean) =>
  asagi
    ? ([[x - UCGEN.yari, y - UCGEN.alt], [x + UCGEN.yari, y - UCGEN.alt], [x, y + UCGEN.ust]] as const)
    : ([[x, y - UCGEN.ust], [x + UCGEN.yari, y + UCGEN.alt], [x - UCGEN.yari, y + UCGEN.alt]] as const);

const daire = (x: number, y: number, r: number) => Array.from({ length: 20 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 10), y + r * Math.sin((k * Math.PI) / 10)] as const);

describe('oyun ağacı sahnesi', () => {
  const konular = YAZILMIS.filter((y) => y.konu.sahne.tur === 'agac');

  it('minimax ve alfa-beta bu sahneyi kullanır', () => {
    expect(konular.map((y) => y.konu.slug).sort()).toEqual(['alfa-beta', 'minimax']);
  });

  it.each([false, true])('düğümler, yapraklar ve alfa-beta etiketleri birbirine binmez, sahnede kalır; telefon %s', (dar) => {
    for (const { konu } of konular) {
      // Hazır ağaçların hepsi ve elle girilebilecek uç puanlar: hepsi 0, hepsi 20, sırayla 0 ve 20, eşit puanlar.
      const elle = [0, 20, -1, 7].map((v) => Object.fromEntries(Array.from({ length: YAPRAK }, (_, k) => [`y${k}`, v < 0 ? (k % 2) * 20 : v])));
      const agaclar: Record<string, number>[] = [...Array.from({ length: 21 }, (_, tohum) => ({ tohum })), ...elle];
      for (const girdi of agaclar) {
        const tohum = JSON.stringify(girdi);
        resolveStates(konu.uret(girdi).timeline).forEach((d, i) => {
          const sekiller: Shape[] = [{ id: 'kok', parts: [ucgen(KOK.x, KOK.y, false)] }];
          MIN_X.forEach((x, m) => {
            sekiller.push({ id: `m-${m}`, parts: [ucgen(x, MIN_Y, true)] });
            const ab = d[`ab-${m}`];
            if (ab) {
              const k = abKutusu(m, Number(ab['a']), Number(ab['b']), dar);
              sekiller.push({ id: `ab-${m}`, parts: [rectPolygon({ x: k.x, y: k.y, width: k.w, height: k.h })] });
            }
          });
          for (let y = 0; y < YAPRAK; y++) {
            sekiller.push({ id: `y-${y}`, parts: [rectPolygon({ x: yaprakX(y) - YAPRAK_BOY.w / 2, y: YAPRAK_Y - YAPRAK_BOY.h / 2, width: YAPRAK_BOY.w, height: YAPRAK_BOY.h })] });
          }
          // Katman yazıları: MAX ve MIN, sol kenarda.
          for (const [ad, y] of [['katman-max', KOK.y], ['katman-min', MIN_Y]] as const) {
            const k = katmanKutusu(y, dar);
            sekiller.push({ id: ad, parts: [rectPolygon({ x: k.x, y: k.y, width: k.w, height: k.h })] });
          }
          const yer = `${konu.slug} tohum ${tohum}, adım ${i + 1}`;
          expect(findOverlaps(sekiller), yer).toEqual([]);
          expect(outOfView(sekiller, AGAC.genislik, AGAC.yukseklik), yer).toEqual([]);
        });
      }
    }
  });

  it('her MIN düğümünün altında üç yaprak var', () => {
    expect(YAPRAK).toBe(DAL * DAL);
  });
});

describe('harita boyama sahnesi', () => {
  it('bölgeler ve sıra listesi birbirine binmez, sahnede kalır; kenarlar başka bir bölgenin içinden geçmez', () => {
    const sekiller: Shape[] = BOLGELER.map((b) => ({ id: b, parts: [daire(YER[b].x, YER[b].y, YARICAP + 6)] }));
    BOLGELER.forEach((_, i) => sekiller.push({ id: `s-${i}`, parts: [rectPolygon({ x: LISTE.x - 6, y: LISTE.y + i * LISTE.satir - 14, width: 112, height: 28 })] }));
    sekiller.push({ id: 'baslik', parts: [rectPolygon({ x: LISTE.x, y: LISTE.y - 30, width: 60, height: 16 })] });
    expect(findOverlaps(sekiller)).toEqual([]);
    expect(outOfView(sekiller, HARITA.genislik, HARITA.yukseklik)).toEqual([]);

    // Bir kenar yalnızca kendi iki ucundaki bölgelere dokunur.
    for (const [a, b] of KOMSULAR) {
      for (const c of BOLGELER) {
        if (c === a || c === b) continue;
        const [p, q, m] = [YER[a], YER[b], YER[c]];
        const t = Math.max(0, Math.min(1, ((m.x - p.x) * (q.x - p.x) + (m.y - p.y) * (q.y - p.y)) / ((q.x - p.x) ** 2 + (q.y - p.y) ** 2)));
        const uzaklik = Math.hypot(p.x + t * (q.x - p.x) - m.x, p.y + t * (q.y - p.y) - m.y);
        expect(uzaklik, `${a}-${b} kenarı ${c} bölgesine çok yakın`).toBeGreaterThan(YARICAP + 6);
      }
    }
  });
});

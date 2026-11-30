import type { StatePatch, Step } from '@root101/cekirdek';
import { ara, bul, manhattan, type Algoritma, type Hucre } from './arama.ts';
import type { Uretim } from './konu.ts';
import { haritaOf } from './labirent-girdisi.ts';

// Labirentte arama konularının ortak adım üreticisi: başlangıç, en çok altı açılma grubu, yol ve özet.
// Hücrelerin içinde gösterilecek sayı konuya göre seçilir: g yol maliyeti, h hedefe uzaklık tahmini, f ikisinin toplamı.
export type HucreSayisi = 'g' | 'h' | 'f' | null;

const GRUP = 6;
const anahtar = (h: Hucre) => `${h[0]},${h[1]}`;

export function labirentUret(algoritma: Algoritma, sayi: HucreSayisi, varsayilanHarita: number) {
  return (girdi: Readonly<Record<string, number>>): Uretim => {
    const harita = haritaOf(girdi, varsayilanHarita);
    const G = bul(harita, 'G');
    const sonuc = ara(harita, algoritma);
    // Duvarlar hedefi kapattıysa arama bütün ulaşılabilir hücreleri açıp yolsuz biter.
    const yolVar = sonuc.yol.length > 1;
    const toplam = sonuc.kayitlar.length;
    const grup = Math.min(GRUP, toplam);
    const acikHucreler: Hucre[] = [];
    harita.forEach((satir, r) => [...satir].forEach((ch, c) => ch !== '#' && acikHucreler.push([r, c])));

    const durum = (idx: number, yol: ReadonlySet<string> = new Set()): StatePatch => {
      const kayit = sonuc.kayitlar[idx];
      const acilan = new Set(sonuc.kayitlar.slice(0, idx + 1).map((k) => anahtar(k.acilan)));
      const sinir = new Set((kayit?.sinir ?? []).map(anahtar));
      const patch: Record<string, Record<string, string | number>> = {};
      for (const h of acikHucreler) {
        const k = anahtar(h);
        const d = yol.has(k) ? 'yol' : acilan.has(k) ? 'ziyaret' : sinir.has(k) ? 'sinir' : 'acik';
        const g = kayit?.g.get(k);
        const n =
          sayi === 'h' ? manhattan(h, G) : g === undefined || d === 'acik' ? -1 : sayi === 'g' ? g : sayi === 'f' ? g + manhattan(h, G) : -1;
        patch[`c-${h[0]}-${h[1]}`] = { d, n };
      }
      return patch;
    };

    const baslangic: Record<string, Record<string, string | number>> = { harita: { s: harita.join('|') } };
    for (const h of acikHucreler) baslangic[`c-${h[0]}-${h[1]}`] = { d: 'acik', n: sayi === 'h' ? manhattan(h, G) : -1 };
    const steps: Step[] = [{ id: 'baslangic', duration: 500, patch: baslangic }];
    for (let k = 1; k <= grup; k++) {
      const idx = Math.ceil((k * toplam) / grup) - 1;
      const kayit = sonuc.kayitlar[idx];
      steps.push({
        id: `genislet@${k}`,
        duration: 700,
        patch: {
          ...durum(idx),
          simdi: { r: kayit?.acilan[0] ?? 0, c: kayit?.acilan[1] ?? 0 },
          deger: { acilan: idx + 1, sinir: kayit?.sinir.length ?? 0, yolUzunlugu: 0, maliyet: 0 },
        },
      });
    }
    const yolKumesi = new Set(yolVar ? sonuc.yol.map(anahtar) : []);
    steps.push(
      {
        id: yolVar ? 'yol' : 'yolyok',
        duration: 900,
        patch: {
          ...durum(toplam - 1, yolKumesi),
          simdi: null,
          rota: yolVar ? { s: sonuc.yol.map((h) => `${h[0]},${h[1]}`).join(' ') } : null,
          deger: { acilan: toplam, sinir: sonuc.kayitlar.at(-1)?.sinir.length ?? 0, yolUzunlugu: sonuc.yol.length - 1, maliyet: sonuc.maliyet },
        },
      },
      { id: 'ozet', duration: 500 },
    );
    return { timeline: { initial: { deger: { acilan: 0, sinir: 1, yolUzunlugu: 0, maliyet: 0 } }, steps } };
  };
}

// Defterle karşılaştırma: açılan hücre sayısı, yolun adım sayısı ve maliyeti.
// Yol yoksa yolun adım sayısı ve maliyeti 0'dır.
export function labirentOzeti(algoritma: Algoritma, harita: readonly string[]): number[] {
  const s = ara(harita, algoritma);
  return [s.kayitlar.length, s.yol.length - 1, s.maliyet];
}

// ----- Ajan: sağ el kuralıyla yürüyen basit refleks ajan -----
// Ajan haritayı bilmez; her an yalnızca sağının ve önünün açık olup olmadığını algılar.
// Kural: sağ açıksa sağa dön ve ilerle; değilse ön açıksa ilerle; ikisi de kapalıysa sola dön.
// Yönler: 0 yukarı, 1 sağ, 2 aşağı, 3 sol. Ajan başlangıçta sağa bakar.
const YON: readonly Hucre[] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

export interface AjanAni {
  readonly r: number;
  readonly c: number;
  readonly yon: number;
  readonly hamle: number;
  readonly donus: number;
}

export function ajanYuru(harita: readonly string[], sinir = 300): { anlar: AjanAni[]; vardi: boolean } {
  const G = bul(harita, 'G');
  const acikMi = (r: number, c: number) => {
    const ch = harita[r]?.[c];
    return ch !== undefined && ch !== '#';
  };
  let [r, c] = bul(harita, 'S');
  let yon = 1;
  let hamle = 0;
  let donus = 0;
  const anlar: AjanAni[] = [{ r, c, yon, hamle, donus }];
  for (let t = 0; t < sinir && !(r === G[0] && c === G[1]); t++) {
    const sag = (yon + 1) % 4;
    const sol = (yon + 3) % 4;
    const [sr, sc] = YON[sag] ?? [0, 0];
    const [or, oc] = YON[yon] ?? [0, 0];
    if (acikMi(r + sr, c + sc)) {
      yon = sag;
      r += sr;
      c += sc;
      hamle++;
    } else if (acikMi(r + or, c + oc)) {
      r += or;
      c += oc;
      hamle++;
    } else {
      yon = sol;
      donus++;
    }
    anlar.push({ r, c, yon, hamle, donus });
  }
  return { anlar, vardi: r === G[0] && c === G[1] };
}

function acikHucrelerOf(harita: readonly string[]): Hucre[] {
  const out: Hucre[] = [];
  harita.forEach((satir, r) => [...satir].forEach((ch, c) => ch !== '#' && out.push([r, c])));
  return out;
}

// Her açık hücreye bir durum yazar; verilen kümelerdekiler ziyaret, sınır ya da yol olur.
function hucreYamasi(
  acik: readonly Hucre[],
  kume: { ziyaret?: ReadonlySet<string>; sinir?: ReadonlySet<string>; yol?: ReadonlySet<string> },
): Record<string, Record<string, string | number>> {
  const patch: Record<string, Record<string, string | number>> = {};
  for (const h of acik) {
    const k = anahtar(h);
    const d = kume.yol?.has(k) ? 'yol' : kume.ziyaret?.has(k) ? 'ziyaret' : kume.sinir?.has(k) ? 'sinir' : 'acik';
    patch[`c-${h[0]}-${h[1]}`] = { d, n: -1 };
  }
  return patch;
}

export function ajanUret(girdi: Readonly<Record<string, number>>): Uretim {
  const harita = haritaOf(girdi, 1);
  const acik = acikHucrelerOf(harita);
  const { anlar, vardi } = ajanYuru(harita);
  const ilk = anlar[0] ?? { r: 0, c: 0, yon: 1, hamle: 0, donus: 0 };
  const komsu = (a: AjanAni) => [(a.yon + 1) % 4, a.yon].map((y) => [a.r + (YON[y]?.[0] ?? 0), a.c + (YON[y]?.[1] ?? 0)] as Hucre);
  const izKadar = (i: number) => anlar.slice(0, i + 1);
  const anDurumu = (i: number) => {
    const iz = izKadar(i);
    const a = anlar[i] ?? ilk;
    return {
      ...hucreYamasi(acik, { ziyaret: new Set(iz.map((x) => anahtar([x.r, x.c]))) }),
      simdi: { r: a.r, c: a.c, yon: a.yon },
      // Yerinde dönülen turlarda konum değişmez; rota çizgisine aynı hücre art arda yazılmaz.
      rota: { s: iz.map((x) => `${x.r},${x.c}`).filter((h, j, t) => j === 0 || h !== t[j - 1]).join(' ') },
      deger: { tik: i, hamle: a.hamle, donus: a.donus },
    };
  };
  const ilkSinir = new Set(komsu(ilk).filter(([r, c]) => (harita[r]?.[c] ?? '#') !== '#').map(anahtar));
  const steps: Step[] = [
    { id: 'ortam', duration: 500, patch: { harita: { s: harita.join('|') }, ...hucreYamasi(acik, {}), simdi: { r: ilk.r, c: ilk.c, yon: ilk.yon } } },
    { id: 'algi', duration: 600, patch: hucreYamasi(acik, { sinir: ilkSinir }) },
    { id: 'kural', duration: 600, patch: anDurumu(Math.min(1, anlar.length - 1)) },
  ];
  const toplam = anlar.length - 1;
  const grup = Math.min(GRUP - 1, Math.max(1, toplam - 1));
  for (let k = 1; k <= grup; k++) {
    const i = Math.max(2, Math.ceil((k * toplam) / (grup + 1)));
    steps.push({ id: `dongu@${k}`, duration: 700, patch: anDurumu(Math.min(i, toplam)) });
  }
  steps.push({ id: vardi ? 'hedef' : 'takildi', duration: 900, patch: anDurumu(toplam) }, { id: 'ozet', duration: 500 });
  return { timeline: { initial: { deger: { tik: 0, hamle: 0, donus: 0 } }, steps } };
}

// Defterle karşılaştırma: algı-eylem döngüsünün tur sayısı, ileri hamle ve yerinde dönüş sayısı.
export function ajanOzeti(harita: readonly string[]): number[] {
  const { anlar } = ajanYuru(harita);
  const son = anlar.at(-1);
  return [anlar.length - 1, son?.hamle ?? 0, son?.donus ?? 0];
}

// ----- Arama problemi: durum, eylemler, geçiş, hedef testi ve yol maliyeti -----
export function problemUret(girdi: Readonly<Record<string, number>>): Uretim {
  const harita = haritaOf(girdi, 2);
  const acik = acikHucrelerOf(harita);
  const S = bul(harita, 'S');
  const G = bul(harita, 'G');
  const eylemler = YON.map(([dr, dc]) => [S[0] + dr, S[1] + dc] as Hucre).filter(([r, c]) => (harita[r]?.[c] ?? '#') !== '#');
  const ilkEylem = eylemler[0] ?? S;
  const { yol, maliyet } = ara(harita, 'ucs');
  const yolVar = yol.length > 1;
  const yolKumesi = new Set(yolVar ? yol.map(anahtar) : []);
  const deger = (d: Partial<Record<'durumSayisi' | 'eylemSayisi' | 'yolUzunlugu' | 'maliyet', number>>) => ({
    deger: { durumSayisi: acik.length, eylemSayisi: eylemler.length, yolUzunlugu: 0, maliyet: 0, ...d },
  });
  const steps: Step[] = [
    { id: 'durum', duration: 500, patch: { harita: { s: harita.join('|') }, ...hucreYamasi(acik, {}), simdi: { r: S[0], c: S[1] }, ...deger({}) } },
    { id: 'eylem', duration: 600, patch: hucreYamasi(acik, { sinir: new Set(eylemler.map(anahtar)) }) },
    {
      id: 'gecis',
      duration: 600,
      patch: { ...hucreYamasi(acik, { ziyaret: new Set([anahtar(S)]) }), simdi: { r: ilkEylem[0], c: ilkEylem[1] }, rota: { s: `${S[0]},${S[1]} ${ilkEylem[0]},${ilkEylem[1]}` } },
    },
    { id: 'hedef', duration: 600, patch: { ...hucreYamasi(acik, {}), simdi: { r: G[0], c: G[1] }, rota: null } },
    {
      id: yolVar ? 'maliyet' : 'yolyok',
      duration: 900,
      patch: {
        ...hucreYamasi(acik, { yol: yolKumesi }),
        simdi: null,
        rota: yolVar ? { s: yol.map((h) => `${h[0]},${h[1]}`).join(' ') } : null,
        ...deger({ yolUzunlugu: yol.length - 1, maliyet }),
      },
    },
    { id: 'uzay', duration: 700, patch: { ...hucreYamasi(acik, { ziyaret: new Set(acik.map(anahtar)), yol: yolKumesi }) } },
    { id: 'ozet', duration: 500 },
  ];
  return { timeline: { initial: deger({}), steps } };
}

// Defterle karşılaştırma: durum sayısı, başlangıçtaki eylem sayısı ve en ucuz yolun maliyeti.
export function problemOzeti(h: readonly string[]): number[] {
  const S = bul(h, 'S');
  const eylem = YON.filter(([dr, dc]) => (h[S[0] + dr]?.[S[1] + dc] ?? '#') !== '#').length;
  return [acikHucrelerOf(h).length, eylem, ara(h, 'ucs').maliyet];
}

import type { SceneState, Value } from '@root101/cekirdek';
import { RENK } from '@neuron101/cizim';
import { doldur } from '@/lib/bicim.ts';
import { ALAN, alanaSigdir, type YuzeyAdi } from '@/lib/yuzey.ts';

// Yüzeyin sayfaya gönderilen hali: her eş yükselti bandının hazır SVG yolu ve en yüksek noktanın yeri.
// Bantlar derlemede hesaplanır; d3-contour tarayıcıya gitmez.
export interface YuzeyCizimi {
  readonly bantlar: readonly string[];
  readonly tepe: { readonly x: number; readonly y: number };
}
export type YuzeyVerisi = Readonly<Partial<Record<YuzeyAdi, YuzeyCizimi>>>;

export const SAHNE = { genislik: 560, yukseklik: 336 } as const;
// Kuşbakışı harita solda kare bir alan; sağda lejant, grafik ve yazılar.
export const HARITA = { x: 12, y: 12, boy: 312 } as const;
export const BOLGE = {
  lejant: { x: 344, y: 14, genislik: 204, yukseklik: 52 },
  grafik: { x: 344, y: 78, genislik: 204, yukseklik: 116 },
  yazi: { x: 344, y: 206, genislik: 204, yukseklik: 118 },
} as const;

// Eş yükselti eşikleri: her eşiğin üstü bir ton koyulaşır. Eşiğin altı ova rengindedir.
export const ESIKLER = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85] as const;
export const BANT_RENKLERI: readonly string[] = [RENK.uzakTepe, ...RENK.toprak];

export const AJAN_R = 5;
export const EN_IYI_R = 10;

// Yüzey koordinatından sahne pikseline ve geri. Yüzeyde y yukarı, sahnede aşağı doğru artar.
const olcek = HARITA.boy / (ALAN.max - ALAN.min);
export const hx = (x: number): number => HARITA.x + (x - ALAN.min) * olcek;
export const hy = (y: number): number => HARITA.y + (ALAN.max - y) * olcek;
export const geriHx = (px: number): number => ALAN.min + (px - HARITA.x) / olcek;
export const geriHy = (py: number): number => ALAN.max - (py - HARITA.y) / olcek;

const sayiOf = (v: Value | undefined, varsayilan = 0): number => (typeof v === 'number' ? v : varsayilan);
// Ajan, iz ve en iyi nokta haritanın dışına çıkmaz: konu sınırlamayı unutursa nokta kaybolmak yerine kenarda görünür.
const ux = (v: Value | undefined) => hx(alanaSigdir(sayiOf(v)));
const uy = (v: Value | undefined) => hy(alanaSigdir(sayiOf(v)));
const yaziOf = (v: Value | undefined): string => (typeof v === 'string' ? v : '');
const RENKLER: Readonly<Record<string, string>> = { pirinc: RENK.pirinc, rota: RENK.rota, gol: RENK.gol, murekkep: RENK.murekkep };

// Bir karede çizilecek her şeyin yeri. Sahne de çakışma testi de bunu kullanır.
// Varlıklar: yuzey {ad}, tepe {opacity}, ajan-* {x, y, renk, vurgu, opacity}, iz-* {x1, y1, x2, y2, opacity},
// en-iyi {x, y, opacity}, grafik {n}, nokta-* {i, deger}, yazi-* {x, y, etiket, opacity}. Ajan, iz ve en iyi nokta
// yüzey koordinatında, yazılar sahne pikselindedir.
export function yuzeyYerlesimi(
  veri: YuzeyVerisi,
  frame: SceneState,
  etiketler: Readonly<Record<string, string>>,
  degerler: Readonly<Record<string, Value | undefined>>,
  dil: 'tr' | 'en',
) {
  // Karede ad yoksa konunun ilk yüzeyi çizilir. Ad verilmiş ama konunun yüzeyleri arasında değilse hiçbir yüzey
  // çizilmez: başka bir yüzeyi sessizce göstermek yanlış bir sahne olurdu. hasOwn, constructor gibi adların
  // nesnenin prototipinden bir şey döndürmesini engeller.
  const ad = yaziOf(frame['yuzey']?.['ad']);
  const cizim = ad ? (Object.hasOwn(veri, ad) ? (veri[ad as YuzeyAdi] ?? null) : null) : (Object.values(veri)[0] ?? null);

  const tepe = cizim && frame['tepe'] ? { x: hx(cizim.tepe.x), y: hy(cizim.tepe.y), opak: sayiOf(frame['tepe']['opacity'], 1) } : null;

  const varliklar = Object.entries(frame);
  const ajanlar = varliklar
    .filter(([id]) => id.startsWith('ajan-'))
    .map(([id, e]) => ({
      id,
      x: ux(e['x']),
      y: uy(e['y']),
      renk: RENKLER[yaziOf(e['renk'])] ?? RENK.pirinc,
      vurgu: sayiOf(e['vurgu']) === 1,
      opak: sayiOf(e['opacity'], 1),
    }));
  const izler = varliklar
    .filter(([id]) => id.startsWith('iz-'))
    .map(([id, e]) => ({
      id,
      x1: ux(e['x1']),
      y1: uy(e['y1']),
      x2: ux(e['x2']),
      y2: uy(e['y2']),
      opak: sayiOf(e['opacity'], 1),
    }));
  const enIyiVarlik = frame['en-iyi'];
  const enIyi = enIyiVarlik
    ? { x: ux(enIyiVarlik['x']), y: uy(enIyiVarlik['y']), opak: sayiOf(enIyiVarlik['opacity'], 1) }
    : null;

  const grafik = frame['grafik'];
  const g = BOLGE.grafik;
  const hamNoktalar = grafik
    ? varliklar
        .filter(([id]) => id.startsWith('nokta-'))
        .map(([id, e]) => ({ id, i: Math.max(0, sayiOf(e['i'])), d: sayiOf(e['deger']) }))
        .sort((a, b) => a.i - b.i)
    : [];
  // Yatay eksen n adıma göre kurulur; n eksik ya da küçükse en büyük sıra numarası kullanılır, nokta kutudan taşmaz.
  const toplam = Math.max(1, sayiOf(grafik?.['n'], 1), ...hamNoktalar.map((p) => p.i));
  const gx = (i: number) => g.x + 12 + (i / toplam) * (g.genislik - 24);
  // Yükseklik 0 ile 1 arasında olduğu için grafiğin dikey ekseni sabittir.
  const gy = (d: number) => g.y + g.yukseklik - 12 - Math.min(1, Math.max(0, d)) * (g.yukseklik - 36);
  const noktalar = hamNoktalar.map((p) => ({ id: p.id, i: p.i, x: gx(p.i), y: gy(p.d) }));

  const yazilar = varliklar
    .filter(([id]) => id.startsWith('yazi-'))
    .map(([id, e]) => ({
      id,
      x: sayiOf(e['x']),
      y: sayiOf(e['y']),
      metin: doldur(etiketler[yaziOf(e['etiket'])] ?? '', degerler, dil),
      opak: sayiOf(e['opacity'], 1),
    }))
    .filter((t) => t.metin);

  return { cizim, tepe, ajanlar, izler, enIyi, grafikVar: Boolean(grafik), noktalar, yazilar };
}

interface Props {
  readonly yuzey: YuzeyVerisi;
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  readonly degerler: Readonly<Record<string, Value | undefined>>;
  readonly dil: 'tr' | 'en';
}

// Kuşbakışı yükseklik haritası: eş yükselti bantları toprak tonlarıyla, ajanlar pirinç noktalar, izleri ince
// çizgiler; en yüksek nokta harita işaretiyle, bulunan en iyi nokta kırmızı halkayla. Sağda lejant ve grafik.
export default function YuzeySahnesi({ yuzey, frame, baslik, etiketler, degerler, dil }: Props) {
  const { cizim, tepe, ajanlar, izler, enIyi, grafikVar, noktalar, yazilar } = yuzeyYerlesimi(yuzey, frame, etiketler, degerler, dil);
  const l = BOLGE.lejant;
  const g = BOLGE.grafik;
  const kare = (l.genislik - 20) / BANT_RENKLERI.length;

  return (
    <svg viewBox={`0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`} role="img" aria-label={baslik} className="yuzey-sahnesi">
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
      <clipPath id="yuzey-kirp">
        <rect x={HARITA.x} y={HARITA.y} width={HARITA.boy} height={HARITA.boy} />
      </clipPath>

      <g clipPath="url(#yuzey-kirp)">
        <rect x={HARITA.x} y={HARITA.y} width={HARITA.boy} height={HARITA.boy} fill={BANT_RENKLERI[0]} />
        {cizim?.bantlar.map((d, i) => (
          <path key={i} d={d} fill={BANT_RENKLERI[i + 1]} fillRule="evenodd" stroke={RENK.murekkep} strokeWidth={0.8} strokeOpacity={0.4} />
        ))}
      </g>
      <rect x={HARITA.x} y={HARITA.y} width={HARITA.boy} height={HARITA.boy} fill="none" stroke={RENK.murekkep} strokeWidth={1.5} />

      {/* Ajanlar kırpılmaz: koordinatları alana çekildiği için en fazla yarıçapları kadar kenardan taşarlar. */}
      <g>
        {izler.map((iz) => (
          <line key={iz.id} x1={iz.x1} y1={iz.y1} x2={iz.x2} y2={iz.y2} stroke={RENK.murekkep} strokeWidth={1.2} strokeLinecap="round" opacity={0.55 * iz.opak} />
        ))}
        {tepe && (
          <path
            d={`M${tepe.x} ${tepe.y - 9} L${tepe.x + 8} ${tepe.y + 5} L${tepe.x - 8} ${tepe.y + 5}Z`}
            fill={RENK.murekkep}
            stroke={RENK.levha}
            strokeWidth={1.2}
            strokeLinejoin="round"
            opacity={tepe.opak}
          />
        )}
        {ajanlar.map((a) => (
          <circle
            key={a.id}
            cx={a.x}
            cy={a.y}
            r={a.vurgu ? AJAN_R + 2 : AJAN_R}
            fill={a.renk}
            stroke={RENK.murekkep}
            strokeWidth={a.vurgu ? 2 : 1.3}
            opacity={a.opak}
          />
        ))}
        {enIyi && (
          <g opacity={enIyi.opak}>
            <circle cx={enIyi.x} cy={enIyi.y} r={EN_IYI_R} fill="none" stroke={RENK.rota} strokeWidth={2.4} />
            <line x1={enIyi.x - EN_IYI_R - 4} y1={enIyi.y} x2={enIyi.x - EN_IYI_R + 3} y2={enIyi.y} stroke={RENK.rota} strokeWidth={2} />
            <line x1={enIyi.x + EN_IYI_R - 3} y1={enIyi.y} x2={enIyi.x + EN_IYI_R + 4} y2={enIyi.y} stroke={RENK.rota} strokeWidth={2} />
          </g>
        )}
      </g>

      <g>
        <text x={l.x} y={l.y + 12} className="sahne-etiketi">
          {etiketler['yukseklik'] ?? ''}
        </text>
        {BANT_RENKLERI.map((renk, i) => (
          <rect key={renk} x={l.x + 10 + i * kare} y={l.y + 20} width={kare} height={12} fill={renk} stroke={RENK.murekkep} strokeWidth={0.8} />
        ))}
        <text x={l.x + 10} y={l.y + 48} textAnchor="middle" className="duzlem-etiketi">
          0
        </text>
        <text x={l.x + l.genislik - 10} y={l.y + 48} textAnchor="middle" className="duzlem-etiketi">
          1
        </text>
      </g>

      {grafikVar && (
        <g>
          <rect x={g.x} y={g.y} width={g.genislik} height={g.yukseklik} rx={6} fill={RENK.levha} stroke={RENK.murekkep} strokeWidth={1.3} />
          <text x={g.x + 10} y={g.y + 17} className="sahne-etiketi">
            {etiketler['grafik'] ?? ''}
          </text>
          {noktalar.length > 1 && (
            <polyline points={noktalar.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none" stroke={RENK.rota} strokeWidth={2} />
          )}
          {noktalar.map((p) => (
            <circle key={p.id} cx={p.x} cy={p.y} r={2.6} fill={RENK.rota} />
          ))}
        </g>
      )}

      {yazilar.map((t) => (
        <text key={t.id} x={t.x} y={t.y} className="duzlem-etiketi" opacity={t.opak}>
          {t.metin}
        </text>
      ))}
    </svg>
  );
}

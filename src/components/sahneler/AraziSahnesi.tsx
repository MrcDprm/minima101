import type { SceneState } from '@root101/cekirdek';
import { egimOku, gorunur, KATMAN_KAYMASI, kesitYolu, RENK, topMerkezi, xOf, yOf, type Olcek } from '@neuron101/cizim';
import { useMemo } from 'react';
import { etiketGenisligi } from './DuzlemSahnesi.tsx';

// Konudan gelen, sayfaya gönderilebilen arazi tanımı: fonksiyonun kendisi değil, eşit aralıklı örnekleri.
export interface AraziVerisi {
  readonly wMin: number;
  readonly wMax: number;
  readonly yMax: number;
  readonly ornekler: readonly number[];
  readonly bayrak?: boolean;
  readonly hedef?: 'dip' | 'tepe';
}

// Bayrağın dikildiği w: örnekler arasında en alçak ya da hedef tepeyse en yüksek nokta.
export function hedefW(a: AraziVerisi): number {
  const tepe = a.hedef === 'tepe';
  let enIyi = 0;
  a.ornekler.forEach((y, i) => {
    const mevcut = a.ornekler[enIyi] ?? 0;
    if (tepe ? y > mevcut : y < mevcut) enIyi = i;
  });
  return a.wMin + ((a.wMax - a.wMin) * enIyi) / (a.ornekler.length - 1);
}

// İşaretli noktanın dolgusu: varsayılan pirinç; karşılaştırmada daha iyi olan rota, daha kötü olan göl rengi.
const isaretRengi = (v: unknown): string => (v === 'rota' ? RENK.rota : v === 'gol' ? RENK.gol : RENK.pirinc);

// Sahne masadaki sahne alanının oranındadır.
export const SAHNE = { genislik: 560, yukseklik: 336 } as const;
// Sahnenin bölgeleri. Etiketler yalnızca kendi bölgelerine yazılır; çakışma testi bunları kullanır.
export const BOLGE = {
  grafik: { x: 376, y: 12, genislik: 168, yukseklik: 80 },
  arazi: { x: 34, y: 118, genislik: 492, yukseklik: 196 },
} as const;
export const TOP_YARICAP = 13;

export function olcekOf(a: AraziVerisi): Olcek {
  return { wMin: a.wMin, wMax: a.wMax, yMax: a.yMax, alan: BOLGE.arazi };
}

// Örneklerin arasını doğrusal doldurarak fonksiyonu geri kurar.
export function fonksiyonOf(a: AraziVerisi): (w: number) => number {
  const n = a.ornekler.length - 1;
  return (w: number) => {
    const t = ((w - a.wMin) / (a.wMax - a.wMin)) * n;
    if (!Number.isFinite(t)) return Number.NaN;
    if (t <= 0) return a.ornekler[0] ?? 0;
    if (t >= n) return a.ornekler[n] ?? 0;
    const i = Math.floor(t);
    const y0 = a.ornekler[i] ?? 0;
    const y1 = a.ornekler[i + 1] ?? y0;
    return y0 + (y1 - y0) * (t - i);
  };
}

const sayiOf = (v: unknown, varsayilan = 0): number => (typeof v === 'number' ? v : varsayilan);

// Eğim oku yüzeyden bu kadar uzakta durur: top yarıçapı artı boşluk.
export const OK_KAYMASI = 34;
// Bayrak etiketi direğin tepesinin üstünde, ortalanmış durur; yamaçtan geçen top ona değmez.
export const ETIKET_YUKSEKLIGI = 60;
// Bayrak etiketinin yazı boyu, sahne-etiketi sınıfıyla aynı.
export const BAYRAK_ETIKETI_BOYU = 13;
export const OK_YARIM = 32;

const turev = (f: (w: number) => number, w: number) => (f(w + 1e-3) - f(w - 1e-3)) / 2e-3;

export const bayrakYeri = (o: Olcek, f: (w: number) => number, w: number) => ({ fx: xOf(o, w), fy: yOf(o, f(w)) });

// Bir karedeki hareketli parçaların yeri. Sahne de çakışma testi de bunu kullanır.
export function araziYerlesimi(o: Olcek, f: (w: number) => number, frame: SceneState) {
  const w = sayiOf(frame['top']?.['w'], Number.NaN);
  const merkez = gorunur(o, f, w) ? topMerkezi(o, f, w, TOP_YARICAP, turev(f, w)) : null;

  const egim = frame['egim'];
  const ew = sayiOf(egim?.['w'], Number.NaN);
  const teget = egim && gorunur(o, f, ew) ? egimOku(o, f, ew, sayiOf(egim['g']), OK_KAYMASI, OK_YARIM) : null;
  // Ok, eğimin tersine, yani inilecek yöne bakar.
  const okUcu = teget ? okBasi(teget, sayiOf(egim?.['g']) < 0) : null;

  const izler = Object.entries(frame)
    .filter(([id]) => id.startsWith('iz-'))
    .map(([id, e]) => ({ id, w: sayiOf(e['w'], Number.NaN), opak: sayiOf(e['opacity'], 1) }))
    .filter((iz) => gorunur(o, f, iz.w))
    .map((iz) => ({ ...iz, x: xOf(o, iz.w), y: yOf(o, f(iz.w)) - 4 }));

  // Yüzeydeki işaretli noktalar, örneğin türevdeki P ve Q.
  const isaretler = Object.entries(frame)
    .filter(([id]) => id.startsWith('isaret-'))
    .map(([id, e]) => {
      const w = sayiOf(e['w'], Number.NaN);
      // sag: 1 ise etiket noktanın sağ üstüne yazılır; yan yana iki noktanın etiketleri böylece ayrışır.
      const sag = sayiOf(e['sag']) === 1;
      return { id, w, x: xOf(o, w), y: yOf(o, f(w)), sag, etiket: typeof e['etiket'] === 'string' ? e['etiket'] : '', renk: isaretRengi(e['renk']), opak: sayiOf(e['opacity'], 1) };
    })
    .filter((n) => gorunur(o, f, n.w));

  // Yüzeyi kesen ya da ona değen doğrular: {w1, w2} iki noktadan geçen kesen, {w, g} bir noktadaki teğet.
  // Her iki uçtan biraz uzatılır ki doğrunun eğimi okunabilsin.
  const birimX = o.alan.genislik / (o.wMax - o.wMin);
  const birimY = o.alan.yukseklik / o.yMax;
  const cizgiler = Object.entries(frame)
    .filter(([id]) => id.startsWith('cizgi-'))
    .flatMap(([id, e]) => {
      let x1: number, y1: number, x2: number, y2: number;
      if (typeof e['w1'] === 'number' && typeof e['w2'] === 'number') {
        [x1, y1, x2, y2] = [xOf(o, e['w1']), yOf(o, f(e['w1'])), xOf(o, e['w2']), yOf(o, f(e['w2']))];
      } else if (typeof e['w'] === 'number' && typeof e['g'] === 'number') {
        const m = -(e['g'] * birimY) / birimX;
        [x1, y1] = [xOf(o, e['w']), yOf(o, f(e['w']))];
        [x2, y2] = [x1 + 1, y1 + m];
      } else return [];
      const uzunluk = Math.hypot(x2 - x1, y2 - y1) || 1;
      const [ux, uy] = [(x2 - x1) / uzunluk, (y2 - y1) / uzunluk];
      const uzat = CIZGI_UZATMA;
      const kesen = typeof e['w1'] === 'number';
      return [{
        id,
        x1: x1 - ux * uzat,
        y1: y1 - uy * uzat,
        x2: (kesen ? x2 : x1) + ux * uzat,
        y2: (kesen ? y2 : y1) + uy * uzat,
        renk: typeof e['renk'] === 'string' && e['renk'] === 'gol' ? RENK.gol : RENK.rota,
        kesik: kesen,
        opak: sayiOf(e['opacity'], 1),
      }];
    });

  return { merkez, teget, okUcu, izler, isaretler, cizgiler };
}

export const CIZGI_UZATMA = 110;

// Doğru parçasının bir ucuna üçgen ok başı.
function okBasi(t: { x1: number; y1: number; x2: number; y2: number }, sonUc: boolean): string {
  const [ux, uy, vx, vy] = sonUc ? [t.x2, t.y2, t.x1, t.y1] : [t.x1, t.y1, t.x2, t.y2];
  const uzunluk = Math.hypot(ux - vx, uy - vy) || 1;
  const dx = (ux - vx) / uzunluk;
  const dy = (uy - vy) / uzunluk;
  const boy = 12;
  const en = 6;
  const bx = ux + dx * 4;
  const by = uy + dy * 4;
  return `M${bx} ${by} L${bx - dx * boy - dy * en} ${by - dy * boy + dx * en} L${bx - dx * boy + dy * en} ${by - dy * boy - dx * en}Z`;
}

interface Props {
  readonly arazi: AraziVerisi;
  readonly frame: SceneState;
  readonly baslik: string;
  readonly etiketler: Readonly<Record<string, string>>;
  // Dar ekranda kamera sahnenin bir bölümüne yaklaşır; başlık ve grafik sahnenin dışında gösterilir.
  readonly dar?: boolean;
}

// Telefonda görünen pencere: arazinin bir bölümü. Yazılar bu pencerede okunur boyda kalır.
export const DAR_PENCERE = { genislik: 400, y: 96, yukseklik: 240 } as const;

// Kamera topu takip eder; top bayrağa yakınsa ikisini birlikte gösterir. Geçiş sürekli olsun diye
// uzaklık arttıkça orta nokta yavaşça topa kayar.
export function kameraX(topX: number | null, bayrakX: number): number {
  const hedef = topX ?? bayrakX;
  const uzaklik = Math.abs(hedef - bayrakX);
  const pay = Math.min(1, Math.max(0, (400 - uzaklik) / 200)) * 0.5;
  const odak = hedef + (bayrakX - hedef) * pay;
  return Math.min(SAHNE.genislik - DAR_PENCERE.genislik, Math.max(0, odak - DAR_PENCERE.genislik / 2));
}

// Telefonda kameranın sol kenarı. Bayrak yoksa kamera topu ya da ilk işaretli noktayı ortalar.
export function kameraOf(topX: number | null, isaretX: number | null, bayrakX: number, bayrakVar: boolean): number {
  const odakX = topX ?? isaretX;
  return bayrakVar ? kameraX(odakX, bayrakX) : kameraX(odakX, odakX ?? bayrakX);
}

// Bayrak etiketinin ortası. Etiket direğin üstüne ortalanır; direk görünen pencerenin kenarına yakınsa etiket
// pencerenin içine kayar. Telefonda kamera arazinin bir bölümünü gösterir: direk pencerenin dışındaysa etiket
// yazılmaz, null döner.
export function bayrakEtiketiX(fx: number, metin: string, pencereX: number, pencereGenislik: number): number | null {
  if (fx < pencereX || fx > pencereX + pencereGenislik) return null;
  const yarim = etiketGenisligi(metin, BAYRAK_ETIKETI_BOYU) / 2;
  const enSol = pencereX + 4 + yarim;
  const enSag = pencereX + pencereGenislik - 4 - yarim;
  // Etiket pencereden genişse en sol yer en sağ yerin sağında kalır; etiket iki yana eşit taşsın diye ortalanır.
  if (enSol > enSag) return pencereX + pencereGenislik / 2;
  return Math.min(enSag, Math.max(enSol, fx));
}

// Kayıp vadisinin kesiti: katmanlı toprak, dipte bayrak, top, teğet, geçilen adımların izi ve köşede kayıp grafiği.
export default function AraziSahnesi({ arazi, frame, baslik, etiketler, dar = false }: Props) {
  const o = useMemo(() => olcekOf(arazi), [arazi]);
  const f = useMemo(() => fonksiyonOf(arazi), [arazi]);
  const katmanlar = useMemo(() => KATMAN_KAYMASI.map((dy) => kesitYolu(o, f, SAHNE, dy)), [o, f]);
  const bayrakW = useMemo(() => hedefW(arazi), [arazi]);

  const { merkez, teget, okUcu, izler, isaretler, cizgiler } = araziYerlesimi(o, f, frame);
  const bayrakVar = arazi.bayrak !== false;
  const egim = frame['egim'];

  const grafik = frame['grafik'];
  const toplamAdim = Math.max(1, sayiOf(grafik?.['n'], 1));
  const ust = Math.max(1e-9, sayiOf(grafik?.['ust'], 1));
  const noktalar = Object.entries(frame)
    .filter(([id]) => id.startsWith('nokta-'))
    .map(([, e]) => ({ i: sayiOf(e['i']), k: sayiOf(e['kayip']) }))
    .sort((a, b) => a.i - b.i);
  const g = BOLGE.grafik;
  const gx = (i: number) => g.x + 12 + (i / toplamAdim) * (g.genislik - 24);
  const gy = (k: number) => g.y + g.yukseklik - 10 - (Math.min(Math.max(k, 0), ust) / ust) * (g.yukseklik - 32);

  const { fx, fy } = bayrakYeri(o, f, bayrakW);
  const kamera = kameraOf(merkez?.x ?? null, isaretler[0]?.x ?? null, fx, bayrakVar);
  const dipMetni = etiketler['dip'] ?? '';
  const dipX = dipMetni ? (dar ? bayrakEtiketiX(fx, dipMetni, kamera, DAR_PENCERE.genislik) : bayrakEtiketiX(fx, dipMetni, 0, SAHNE.genislik)) : null;
  const gorunum = dar
    ? `${kamera.toFixed(1)} ${DAR_PENCERE.y} ${DAR_PENCERE.genislik} ${DAR_PENCERE.yukseklik}`
    : `0 0 ${SAHNE.genislik} ${SAHNE.yukseklik}`;

  return (
    <svg viewBox={gorunum} role="img" aria-label={baslik} className="arazi-sahnesi">
      <rect width={SAHNE.genislik} height={SAHNE.yukseklik} fill={RENK.levha} />
      <path
        d="M0 176 C76 130 140 152 191 162 C254 174 299 122 375 130 C445 138 503 164 560 150 L560 336 L0 336Z"
        fill={RENK.uzakTepe}
        stroke={RENK.murekkep}
        strokeWidth={1.2}
      />
      {katmanlar.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={RENK.toprak[i + 1]}
          stroke={RENK.murekkep}
          strokeWidth={i ? 0.8 : 2}
          strokeOpacity={i ? 0.45 : 1}
        />
      ))}

      {bayrakVar && (
        <g>
      <line x1={fx} y1={fy} x2={fx} y2={fy - 52} stroke={RENK.murekkep} strokeWidth={2} />
      <path
        d={`M${fx} ${fy - 52} L${fx + 28} ${fy - 44} L${fx} ${fy - 36}Z`}
        fill={RENK.rota}
        stroke={RENK.murekkep}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      {dipX !== null && (
        <text x={dipX} y={fy - ETIKET_YUKSEKLIGI} textAnchor="middle" className="sahne-etiketi">
          {dipMetni}
        </text>
      )}
        </g>
      )}

      <clipPath id="arazi-kirp">
        <rect width={SAHNE.genislik} height={SAHNE.yukseklik} />
      </clipPath>
      <g clipPath="url(#arazi-kirp)">
        {cizgiler.map((c) => (
          <line
            key={c.id}
            x1={c.x1}
            y1={c.y1}
            x2={c.x2}
            y2={c.y2}
            stroke={c.renk}
            strokeWidth={c.kesik ? 2.2 : 3}
            strokeDasharray={c.kesik ? '8 6' : undefined}
            strokeLinecap="round"
            opacity={c.opak}
          />
        ))}
      </g>
      {isaretler.map((n) => (
        <g key={n.id} opacity={n.opak}>
          <circle cx={n.x} cy={n.y} r={6} fill={n.renk} stroke={RENK.murekkep} strokeWidth={1.8} />
          {n.etiket && etiketler[n.etiket] && (
            <text x={n.sag ? n.x + 10 : n.x - 10} y={n.y - 12} textAnchor={n.sag ? 'start' : 'end'} className="duzlem-etiketi">
              {etiketler[n.etiket]}
            </text>
          )}
        </g>
      ))}

      {izler.map((iz) => (
        <circle key={iz.id} cx={iz.x} cy={iz.y} r={3.4} fill={RENK.rota} opacity={iz.opak} />
      ))}

      {teget && (
        <g opacity={sayiOf(egim?.['opacity'], 1)}>
          <line x1={teget.x1} y1={teget.y1} x2={teget.x2} y2={teget.y2} stroke={RENK.rota} strokeWidth={3} strokeLinecap="round" />
          {okUcu && <path d={okUcu} fill={RENK.rota} />}
        </g>
      )}

      {merkez && (
        <g>
          <circle cx={merkez.x} cy={merkez.y} r={TOP_YARICAP} fill={RENK.pirinc} stroke={RENK.murekkep} strokeWidth={2} />
          <circle cx={merkez.x - 4} cy={merkez.y - 4} r={3.5} fill="#ffffff" fillOpacity={0.8} />
        </g>
      )}

      <g display={dar || !grafik ? 'none' : undefined}>
        <rect x={g.x} y={g.y} width={g.genislik} height={g.yukseklik} rx={6} fill={RENK.levha} stroke={RENK.murekkep} strokeWidth={1.3} />
        <text x={g.x + 10} y={g.y + 17} className="sahne-etiketi">
          {etiketler['grafik'] ?? ''}
        </text>
        {noktalar.length > 1 && (
          <polyline
            points={noktalar.map((p) => `${gx(p.i).toFixed(1)},${gy(p.k).toFixed(1)}`).join(' ')}
            fill="none"
            stroke={RENK.rota}
            strokeWidth={2}
          />
        )}
        {noktalar.map((p) => (
          <circle key={p.i} cx={gx(p.i)} cy={gy(p.k)} r={2.6} fill={RENK.rota} />
        ))}
      </g>
    </svg>
  );
}

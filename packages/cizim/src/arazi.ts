// Arazi sahnesinin geometrisi: bir fonksiyonun grafiği toprak kesiti olarak çizilir.
// Yalnızca sayı ve SVG yol metni üretir; çizimi React bileşeni yapar. Böylece geometri tarayıcısız test edilir.

export interface Kutu {
  readonly x: number;
  readonly y: number;
  readonly genislik: number;
  readonly yukseklik: number;
}

export interface Olcek {
  // Fonksiyonun tanım aralığı ve gösterilen en büyük değer.
  readonly wMin: number;
  readonly wMax: number;
  readonly yMax: number;
  // Çizimin kapladığı alan: arazinin en alçak ve en yüksek noktası bu kutunun içinde kalır.
  readonly alan: Kutu;
}

export const xOf = (o: Olcek, w: number): number => o.alan.x + ((w - o.wMin) / (o.wMax - o.wMin)) * o.alan.genislik;

// Değer yMax'ı geçerse arazi kutunun tepesinde düzleşir.
export const yOf = (o: Olcek, deger: number): number =>
  o.alan.y + o.alan.yukseklik - (Math.min(deger, o.yMax) / o.yMax) * o.alan.yukseklik;

export const wOf = (o: Olcek, x: number): number => o.wMin + ((x - o.alan.x) / o.alan.genislik) * (o.wMax - o.wMin);

// Fonksiyonun grafiği altı dolu bir kesit olarak; dy kadar aşağı kaydırılmış kopyalar alt katmanları çizer.
// Kesit sahnenin sol ve sağ kenarına kadar düz devam eder, altı sahnenin dibine iner.
export function kesitYolu(o: Olcek, f: (w: number) => number, sahne: { genislik: number; yukseklik: number }, dy = 0, ornek = 160): string {
  const parcalar: string[] = [`M0 ${sahne.yukseklik}`, `L0 ${(yOf(o, f(o.wMin)) + dy).toFixed(1)}`];
  for (let i = 0; i <= ornek; i++) {
    const w = o.wMin + ((o.wMax - o.wMin) * i) / ornek;
    parcalar.push(`L${xOf(o, w).toFixed(1)} ${(yOf(o, f(w)) + dy).toFixed(1)}`);
  }
  parcalar.push(`L${sahne.genislik} ${(yOf(o, f(o.wMax)) + dy).toFixed(1)}`, `L${sahne.genislik} ${sahne.yukseklik}`, 'Z');
  return parcalar.join(' ');
}

// Katmanların kaydırma miktarları: derine indikçe kalınlaşır.
export const KATMAN_KAYMASI = [0, 18, 38, 62, 90] as const;

// w noktasındaki teğetin iki ucu; yarim, x ekseninde teğetin yarı uzunluğu.
export function tegetUclari(o: Olcek, f: (w: number) => number, egim: number, w: number, yarim: number) {
  const dw = ((o.wMax - o.wMin) * yarim) / o.alan.genislik;
  return {
    x1: xOf(o, w - dw),
    y1: yOf(o, f(w) - egim * dw),
    x2: xOf(o, w + dw),
    y2: yOf(o, f(w) + egim * dw),
  };
}

// Değer sahnede görünür mü: tanım aralığında ve arazinin düzleştiği tepenin altında.
export const gorunur = (o: Olcek, f: (w: number) => number, w: number): boolean =>
  Number.isFinite(w) && w >= o.wMin && w <= o.wMax && f(w) < o.yMax;

// Yüzeyin w noktasındaki piksel eğimi ve yukarı bakan birim normali. g, fonksiyonun o noktadaki türevi.
function yuzey(o: Olcek, f: (w: number) => number, w: number, g: number) {
  const m = -(g * (o.alan.yukseklik / o.yMax)) / (o.alan.genislik / (o.wMax - o.wMin));
  const boy = Math.hypot(1, m);
  return { x: xOf(o, w), y: yOf(o, f(w)), t: { x: 1 / boy, y: m / boy }, n: { x: m / boy, y: -1 / boy } };
}

// Topun merkezi: yüzeye dik doğrultuda, yarıçap kadar dışarıda; dik yamaçta da toprağa gömülmez.
export function topMerkezi(o: Olcek, f: (w: number) => number, w: number, yaricap: number, g = 0) {
  const y = yuzey(o, f, w, g);
  return { x: y.x + y.n.x * yaricap, y: y.y + y.n.y * yaricap };
}

// Eğim oku: yüzeye paralel, topun dışında kalacak kadar yukarıda, sabit uzunlukta.
export function egimOku(o: Olcek, f: (w: number) => number, w: number, g: number, kayma: number, yarim: number) {
  const y = yuzey(o, f, w, g);
  const cx = y.x + y.n.x * kayma;
  const cy = y.y + y.n.y * kayma;
  return { x1: cx - y.t.x * yarim, y1: cy - y.t.y * yarim, x2: cx + y.t.x * yarim, y2: cy + y.t.y * yarim };
}

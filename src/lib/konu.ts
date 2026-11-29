import type { Timeline } from '@root101/cekirdek';

// Kendin dene bölümündeki bir sayı girdisi. Sınırlar kaydırıcıyı da, doğrulamayı da belirler.
export interface Girdi {
  readonly id: string;
  readonly min: number;
  readonly max: number;
  readonly adim: number;
  readonly varsayilan: number;
}

// Kod panelinin bir sekmesi. Satırlardaki {ad} yerleri girdilerle doldurulur, örneğin lr = {lr}.
// isaret: hangi adım anahtarında hangi satırların yanacağı; satır numaraları 1'den başlar.
export interface KodSekmesi {
  readonly kutuphane: string;
  readonly satirlar: readonly string[];
  readonly isaret: Readonly<Record<string, readonly number[]>>;
}


// Arazi sahnesinin fonksiyonu ve çizilecek aralığı. Sayfa bunu örnekleyip sahneye gönderir.
export interface AraziTanimi {
  readonly wMin: number;
  readonly wMax: number;
  readonly yMax: number;
  readonly f: (w: number) => number;
  // Dipteki bayrak; türev gibi en düşük noktanın konu olmadığı yerlerde kapatılır.
  readonly bayrak?: boolean;
}

// Vektör düzleminin görünen aralığı. Birimler iki eksende eşit çizilir; yMax sahnenin oranından türetilir.
export interface DuzlemTanimi {
  readonly xMin: number;
  readonly xMax: number;
  readonly yMin: number;
  // Alan diyagramı gibi eksenlerin anlam taşımadığı sahnelerde eksenler çizilmez.
  readonly eksenler?: boolean;
}

// Labirent hücrelerinde yazan sayı: BFS'te başlangıçtan adım, uniform cost'ta g, sezgiselde h, A*'da f; DFS'te sayı yok.
export type LabirentSayisi = 'adim' | 'g' | 'h' | 'f' | null;

export type SahneTanimi =
  | { readonly tur: 'arazi'; readonly arazi: AraziTanimi }
  | { readonly tur: 'duzlem'; readonly duzlem: DuzlemTanimi }
  | { readonly tur: 'tezgah' }
  | { readonly tur: 'grafik' }
  | { readonly tur: 'carklar' }
  | { readonly tur: 'labirent'; readonly sayi: LabirentSayisi }
  | { readonly tur: 'agac' }
  | { readonly tur: 'harita' };

// Hesaplanan bir konunun ürettiği her şey. Adım kimlikleri "anahtar" ya da "anahtar@n" biçimindedir;
// metin dosyasındaki adımlar anahtara göre aranır.
export interface Uretim {
  readonly timeline: Timeline;
  // Uç durum uyarısının anahtarı, örneğin öğrenme oranı çok büyükse.
  readonly uyari?: string;
}

export interface Konu {
  readonly unite: string;
  readonly slug: string;
  // Ünite içindeki sırası, 1'den başlar.
  readonly sira: number;
  readonly sahne: SahneTanimi;
  // Önce bunları bil ve ilgili konular: "unite/konu" biçiminde adresler.
  readonly onKosul: readonly string[];
  readonly ilgili: readonly string[];
  readonly girdiler: readonly Girdi[];
  readonly uret: (girdi: Readonly<Record<string, number>>) => Uretim;
  readonly kod: { readonly sifirdan: KodSekmesi; readonly kutuphane: KodSekmesi };
  // Defterin beklenen hücresi her örnek girdi için bir sonuç yazdırır; test aynı girdiyle bunu çağırıp karşılaştırır.
  readonly defter: { readonly hesapla: (girdi: Readonly<Record<string, number>>) => unknown };
}

export const konuTanimla = <T extends Konu>(konu: T): T => konu;

// "egim@3" → "egim"
export const adimAnahtari = (id: string): string => id.split('@')[0] ?? id;

export const varsayilanGirdi = (konu: Konu): Record<string, number> =>
  Object.fromEntries(konu.girdiler.map((g) => [g.id, g.varsayilan]));

// Girdi sınırların dışındaysa ya da sayı değilse hangi girdinin hatalı olduğunu döndürür.
export function girdiHatasi(konu: Konu, girdi: Readonly<Record<string, number>>): string | null {
  for (const g of konu.girdiler) {
    const v = girdi[g.id];
    if (v === undefined || !Number.isFinite(v) || v < g.min || v > g.max) return g.id;
  }
  return null;
}

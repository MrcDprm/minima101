import { yaprakAletleri } from '@/lib/alet-turleri.ts';
import { agacGirdileri, agacOf, agacUyarla, minimaxOzeti, minimaxUret } from '@/lib/oyun-agaci.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'minimax',
  sira: 8,
  sahne: { tur: 'agac' },
  onKosul: ["arama/dfs"],
  ilgili: ["arama/alfa-beta"],
  // Yapraklara tıklanıp puanları değiştirilir; hazır ağaç seçilince yapraklar o ağaçtan dolar.
  girdiler: agacGirdileri(),
  aletler: yaprakAletleri,
  uyarla: agacUyarla,
  uret: minimaxUret,
  defter: { hesapla: (g) => minimaxOzeti(agacOf(g)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "def minimax(d, max_mi):",
        "    if isinstance(d, int):",
        "        return d",
        "    v = [minimax(c, not max_mi)",
        "         for c in d]",
        "    if max_mi:",
        "        return max(v)",
        "    return min(v)",
        "",
        "agac = agac_uret({tohum:t})",
        "print(minimax(agac, True))",
      ],
      isaret: { agac: [10], min: [2, 3, 4, 5, 8], max: [6, 7], hamle: [11], ozet: [1] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        "import numpy as np",
        "",
        "agac = np.array(agac_uret({tohum:t}))",
        "minler = agac.min(axis=1)",
        "kok = minler.max()",
        "hamle = minler.argmax() + 1",
        "print(minler, kok, hamle)",
      ],
      isaret: { agac: [3], min: [4], max: [5, 6], hamle: [6, 7], ozet: [7] },
    },
  },
});

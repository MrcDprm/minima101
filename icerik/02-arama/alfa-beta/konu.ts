import { yaprakAletleri } from '@/lib/alet-turleri.ts';
import { agacGirdileri, agacOf, agacUyarla, alfaBetaOzeti, alfaBetaUret } from '@/lib/oyun-agaci.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'alfa-beta',
  sira: 9,
  sahne: { tur: 'agac' },
  onKosul: ["arama/minimax"],
  ilgili: ["arama/minimax", "arama/a-yildiz"],
  // Yapraklara tıklanıp puanları değiştirilir; hazır ağaç seçilince yapraklar o ağaçtan dolar.
  girdiler: agacGirdileri(),
  aletler: yaprakAletleri,
  uyarla: agacUyarla,
  uret: alfaBetaUret,
  defter: { hesapla: (g) => alfaBetaOzeti(agacOf(g)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "def ab(d, a, b, max_mi):",
        "    if isinstance(d, int):",
        "        return d",
        "    if max_mi:",
        "        for c in d:",
        "            v = ab(c, a, b, False)",
        "            a = max(a, v)",
        "        return a",
        "    for c in d:",
        "        b = min(b, ab(c, a, b, True))",
        "        if b <= a:",
        "            break",
        "    return b",
        "",
        "agac = agac_uret({tohum:t})",
        "inf = float(\"inf\")",
        "print(ab(agac, -inf, inf, True))",
      ],
      isaret: { agac: [15], pencere: [1, 16, 17], dal: [5, 6, 7, 9, 10, 13], buda: [10, 11, 12], kok: [8, 17], ozet: [11, 12] },
    },
    kutuphane: {
      kutuphane: 'NumPy',
      satirlar: [
        "import numpy as np",
        "",
        "agac = np.array(agac_uret({tohum:t}))",
        "kok = agac.min(axis=1).max()",
        "print(kok)",
      ],
      isaret: { agac: [3], pencere: [3], dal: [4], buda: [4], kok: [4, 5], ozet: [5] },
    },
  },
});

import { kisitOzeti, kisitUret } from '@/lib/kisit.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'kisit-saglama',
  sira: 10,
  sahne: { tur: 'harita' },
  onKosul: ["arama/dfs"],
  ilgili: ["arama/arama-problemi", "arama/alfa-beta"],
  girdiler: [
    { id: 'renk', min: 2, max: 4, adim: 1, varsayilan: 3 },
    { id: 'sira', min: 1, max: 2, adim: 1, varsayilan: 1 },
  ],
  uret: kisitUret,
  defter: { hesapla: (g) => kisitOzeti(Math.round(g['renk'] ?? 3), Math.round(g['sira'] ?? 1)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "RENKLER = [\"kırmızı\", \"mavi\",",
        "           \"sarı\", \"yeşil\"][:{renk:t}]",
        "",
        "def geri_izle(atama, sira):",
        "    if len(atama) == len(sira):",
        "        return atama",
        "    b = sira[len(atama)]",
        "    for r in RENKLER:",
        "        if uyar(b, r, atama):",
        "            atama[b] = r",
        "            s = geri_izle(atama, sira)",
        "            if s:",
        "                return s",
        "            del atama[b]",
        "    return None",
        "",
        "def uyar(b, r, atama):",
        "    return all(atama.get(k) != r",
        "               for k in KOMSU[b])",
      ],
      isaret: { harita: [1, 2], kisit: [17, 18, 19], ata: [7, 8, 9, 10, 11], geri: [14, 15], cozum: [5, 6, 13], yok: [15], ozet: [4] },
    },
    kutuphane: {
      kutuphane: 'python-constraint',
      satirlar: [
        "from constraint import Problem",
        "",
        "p = Problem()",
        "p.addVariables(BOLGELER,",
        "               RENKLER[:{renk:t}])",
        "for a, b in KOMSULAR:",
        "    p.addConstraint(",
        "        lambda x, y: x != y, (a, b))",
        "print(p.getSolution())",
      ],
      isaret: { harita: [3, 4, 5], kisit: [6, 7, 8], ata: [9], geri: [9], cozum: [9], yok: [9], ozet: [9] },
    },
  },
});

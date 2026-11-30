import { haritaOf, KALEMLER, labirentBoya, labirentGirdileri, labirentUyarla } from '@/lib/labirent-girdisi.ts';
import { problemOzeti, problemUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'arama-problemi',
  sira: 2,
  sahne: { tur: 'labirent', sayi: null },
  onKosul: ["arama/ajan"],
  ilgili: ["arama/bfs", "arama/uniform-cost"],
  // Labirent sahnede kalemle çizilir; hazır harita seçilince hücreler o haritadan dolar.
  girdiler: labirentGirdileri(2),
  kalemler: KALEMLER,
  boya: labirentBoya,
  uyarla: labirentUyarla,
  uret: problemUret,
  defter: { hesapla: (g) => problemOzeti(haritaOf(g, 2)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "class Labirent:",
        "    def __init__(self, harita):",
        "        self.h = harita",
        "        self.baslangic = (0, 0)",
        "",
        "    def eylemler(self, d):",
        "        r, c = d",
        "        adaylar = [(r-1, c), (r, c+1),",
        "                   (r+1, c), (r, c-1)]",
        "        return [a for a in adaylar",
        "                if self.acik(a)]",
        "",
        "    def sonuc(self, d, eylem):",
        "        return eylem",
        "",
        "    def hedef_mi(self, d):",
        "        return d == (6, 11)",
        "",
        "    def maliyet(self, eylem):",
        "        if self.camur(eylem):",
        "            return 3",
        "        return 1",
      ],
      isaret: { durum: [1, 2, 3, 4], eylem: [6, 7, 8, 9, 10, 11], gecis: [13, 14], hedef: [16, 17], maliyet: [19, 20, 21, 22], uzay: [6, 13], ozet: [1] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "G = nx.grid_2d_graph(7, 12)",
        "G.remove_nodes_from(duvarlar)",
        "print(G.number_of_nodes())",
        "print(list(G.neighbors((0, 0))))",
        "print((6, 11) in G)",
        "yol = nx.dijkstra_path(",
        "    G, (0, 0), (6, 11), weight=w)",
      ],
      isaret: { durum: [3, 4, 5], eylem: [6], gecis: [6], hedef: [7], maliyet: [8, 9], uzay: [3, 4, 5], ozet: [9] },
    },
  },
});

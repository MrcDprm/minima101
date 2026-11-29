import { labirentOzeti, labirentUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'bfs',
  sira: 3,
  sahne: { tur: 'labirent', sayi: 'adim' },
  onKosul: ["arama/arama-problemi"],
  ilgili: ["arama/dfs", "arama/uniform-cost"],
  girdiler: [{ id: 'harita', min: 1, max: 3, adim: 1, varsayilan: 1 }],
  uret: labirentUret('bfs', 'g', 1),
  defter: { hesapla: (g) => labirentOzeti('bfs', Math.round(g['harita'] ?? 1)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "from collections import deque",
        "",
        "def bfs(harita, S, G):",
        "    kuyruk = deque([S])",
        "    ebeveyn = {S: None}",
        "    while kuyruk:",
        "        x = kuyruk.popleft()",
        "        if x == G:",
        "            break",
        "        for k in komsular(harita, x):",
        "            if k not in ebeveyn:",
        "                ebeveyn[k] = x",
        "                kuyruk.append(k)",
        "    return ebeveyn",
      ],
      isaret: { baslangic: [3, 4, 5], genislet: [6, 7, 10, 11, 12, 13], yol: [8, 9, 14], ozet: [14] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "G = nx.grid_2d_graph(7, 12)",
        "G.remove_nodes_from(duvarlar)",
        "yol = nx.shortest_path(",
        "    G, (0, 0), (6, 11))",
        "print(len(yol) - 1)",
      ],
      isaret: { baslangic: [3, 4], genislet: [5, 6], yol: [5, 6, 7], ozet: [7] },
    },
  },
});

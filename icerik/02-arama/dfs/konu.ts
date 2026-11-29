import { labirentOzeti, labirentUret } from '@/lib/labirent-konusu.ts';
import { konuTanimla } from '@/lib/konu.ts';

export default konuTanimla({
  unite: 'arama',
  slug: 'dfs',
  sira: 4,
  sahne: { tur: 'labirent', sayi: null },
  onKosul: ["arama/bfs"],
  ilgili: ["arama/bfs", "arama/kisit-saglama"],
  girdiler: [{ id: 'harita', min: 1, max: 3, adim: 1, varsayilan: 3 }],
  uret: labirentUret('dfs', null, 3),
  defter: { hesapla: (g) => labirentOzeti('dfs', Math.round(g['harita'] ?? 3)) },
  kod: {
    sifirdan: {
      kutuphane: 'Python',
      satirlar: [
        "def dfs(harita, S, G):",
        "    yigin = [S]",
        "    kapali = set()",
        "    ebeveyn = {}",
        "    while yigin:",
        "        x = yigin.pop()",
        "        if x in kapali:",
        "            continue",
        "        kapali.add(x)",
        "        if x == G:",
        "            break",
        "        for k in komsular(harita, x):",
        "            if k not in kapali:",
        "                ebeveyn[k] = x",
        "                yigin.append(k)",
        "    return ebeveyn",
      ],
      isaret: { baslangic: [1, 2, 3, 4], genislet: [5, 6, 9, 12, 13, 14, 15], yol: [10, 11, 16], ozet: [16] },
    },
    kutuphane: {
      kutuphane: 'NetworkX',
      satirlar: [
        "import networkx as nx",
        "",
        "G = nx.grid_2d_graph(7, 12)",
        "G.remove_nodes_from(duvarlar)",
        "sira = list(nx.dfs_preorder_nodes(",
        "    G, (0, 0)))",
        "print(sira.index((6, 11)))",
      ],
      isaret: { baslangic: [3, 4], genislet: [5, 6], yol: [7], ozet: [7] },
    },
  },
});

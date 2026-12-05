// Halka tutamacının yarıçapı, sahne pikselinde. Telefonda sahne küçüldüğü için büyür. Tutamaç katmanı halkayı bu
// yarıçapla çizer; düzlem ve veri sahneleri etiketleri bu halkanın dışına yazar. Sahneler bu ölçüyü oynatıcının
// bileşeninden değil buradan alır.
const HALKA = { genis: 12, dar: 17 } as const;

export const halkaOf = (dar: boolean): number => (dar ? HALKA.dar : HALKA.genis);

// Bu sayıdan çok tutamaç varsa halkalar soluk çizilir.
export const KALABALIK = 12;

import { useQuizQuestion } from '@root101/cekirdek/react';
import { useId, useState } from 'react';
import { doldur } from '@/lib/bicim.ts';
import { UI, type Dil } from '@/i18n/ui.ts';

export interface Soru {
  readonly soru: string;
  readonly secenekler: readonly string[];
  readonly dogru: number;
  readonly aciklama: string;
}

function SoruKarti({ soru, dil }: { soru: Soru; dil: Dil }) {
  const ui = UI[dil];
  const kimlik = useId();
  const { choice, missingChoice, result, choose, check } = useQuizQuestion(soru.dogru);
  return (
    <fieldset className="soru-karti">
      <legend>{soru.soru}</legend>
      {soru.secenekler.map((s, i) => (
        <label key={i} className="secenek">
          <input type="radio" name={kimlik} checked={choice === i} onChange={() => choose(i)} />
          <span>{s}</span>
        </label>
      ))}
      <button type="button" onClick={check}>
        {ui.kontrolEt}
      </button>
      <div aria-live="polite">
        {missingChoice && <p className="hata">{ui.secimYok}</p>}
        {result && (
          <p className={result === 'correct' ? 'sonuc dogru' : 'sonuc yanlis'}>
            <strong>{result === 'correct' ? ui.dogru : ui.yanlis}</strong> {soru.aciklama}
          </p>
        )}
      </div>
    </fieldset>
  );
}

// Kendini sına: sorular tek tek gelir, böylece panelin içinde de kaydırma gerekmez.
// Her soru kendi anahtarıyla çizilir; soru değişince seçim ve sonuç sıfırlanır.
export default function KendiniSina({ sorular, dil }: { sorular: readonly Soru[]; dil: Dil }) {
  const ui = UI[dil];
  const [sira, setSira] = useState(0);
  const soru = sorular[sira];
  if (!soru) return null;
  return (
    <div className="kendini-sina">
      <div className="soru-gezinme">
        <button type="button" onClick={() => setSira(sira - 1)} disabled={sira === 0} aria-label={ui.oncekiSoru}>
          ←
        </button>
        <span className="sayac">{doldur(ui.soruSayaci, { n: sira + 1, toplam: sorular.length })}</span>
        <button type="button" onClick={() => setSira(sira + 1)} disabled={sira === sorular.length - 1} aria-label={ui.sonrakiSoru}>
          →
        </button>
      </div>
      <SoruKarti key={sira} soru={soru} dil={dil} />
    </div>
  );
}

import { useQuizQuestion } from '@root101/cekirdek/react';
import { useId } from 'react';
import { UI, type Dil } from '@/i18n/ui.ts';

export interface Soru {
  readonly soru: string;
  readonly secenekler: readonly string[];
  readonly dogru: number;
  readonly aciklama: string;
}

function SoruKarti({ soru, sira, dil }: { soru: Soru; sira: number; dil: Dil }) {
  const ui = UI[dil];
  const kimlik = useId();
  const { choice, missingChoice, result, choose, check } = useQuizQuestion(soru.dogru);
  return (
    <fieldset className="soru-karti">
      <legend>
        {sira}. {soru.soru}
      </legend>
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

// Kendini sına: her soru ayrı kontrol edilir, cevabın açıklaması hemen altında çıkar.
export default function KendiniSina({ sorular, dil }: { sorular: readonly Soru[]; dil: Dil }) {
  return (
    <div className="kendini-sina">
      {sorular.map((s, i) => (
        <SoruKarti key={i} soru={s} sira={i + 1} dil={dil} />
      ))}
    </div>
  );
}

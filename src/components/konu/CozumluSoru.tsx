import { useWorkedSolution } from '@root101/cekirdek/react';
import { UI, type Dil } from '@/i18n/ui.ts';

interface Props {
  readonly soru: string;
  readonly adimlar: readonly string[];
  readonly cevap: string;
  readonly dil: Dil;
}

// Çözümlü sınav sorusu: çözüm adım adım, en sonda cevap açılır.
export default function CozumluSoru({ soru, adimlar, cevap, dil }: Props) {
  const ui = UI[dil];
  const { reveal, restart, shown, answerShown, next } = useWorkedSolution(adimlar.length);
  return (
    <div className="cozumlu-soru">
      <p className="soru">{soru}</p>
      <ol className="cozum" aria-live="polite">
        {adimlar.slice(0, shown).map((a, i) => (
          <li key={i}>{a}</li>
        ))}
      </ol>
      {answerShown && (
        <p className="cevap">
          <strong>{ui.cevap}:</strong> {cevap}
        </p>
      )}
      {next ? (
        <button type="button" onClick={reveal}>
          {next === 'step' ? ui.sonrakiAdim : ui.cevabiGoster}
        </button>
      ) : (
        <button type="button" onClick={restart}>
          {ui.bastan}
        </button>
      )}
    </div>
  );
}

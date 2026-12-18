import React, { useEffect } from 'react';
import { RichQuizText } from '../../lib/twemoji';

interface KahootChoiceGridProps {
  options: string[];
  chosenIndex?: number | number[] | null;
  correctIndex?: number | number[] | null;
  hiddenIndices?: number[];
  disabled?: boolean;
  multiSelect?: boolean;
  onSelect: (index: number) => void;
}

const SHAPES = [
  // Triangle
  <svg key="tri" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 4 22 20H2Z" />
  </svg>,
  // Diamond
  <svg key="dia" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 2 22 12 12 22 2 12Z" />
  </svg>,
  // Circle
  <svg key="cir" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
  </svg>,
  // Square
  <svg key="sq" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <rect x="4" y="4" width="16" height="16" rx="2.5" />
  </svg>,
];

export const KahootChoiceGrid: React.FC<KahootChoiceGridProps> = ({
  options,
  chosenIndex = null,
  correctIndex = null,
  hiddenIndices = [],
  disabled = false,
  onSelect,
}) => {
  const hasReveal = correctIndex !== null && correctIndex !== undefined;

  useEffect(() => {
    if (disabled || hasReveal) return;
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length && !hiddenIndices.includes(n - 1)) {
        onSelect(n - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [disabled, hasReveal, options.length, hiddenIndices, onSelect]);

  const isSelected = (i: number) =>
    Array.isArray(chosenIndex) ? chosenIndex.includes(i) : chosenIndex === i;

  const isCorrect = (i: number) =>
    Array.isArray(correctIndex) ? correctIndex.includes(i) : correctIndex === i;

  return (
    <div className="answer-grid" role="group" aria-label="Answer choices">
      {options.map((opt, idx) => {
        const hidden = hiddenIndices.includes(idx);
        const selected = isSelected(idx);
        const winner = hasReveal && isCorrect(idx);
        const dimmed =
          hidden ||
          (hasReveal ? !winner : chosenIndex !== null && !Array.isArray(chosenIndex) && !selected);

        return (
          <button
            key={idx}
            type="button"
            disabled={disabled || hidden}
            className={`kh-answer-btn idx-${idx % 4} ${dimmed ? 'dimmed' : ''} ${winner ? 'winner' : ''}`}
            onClick={() => onSelect(idx)}
          >
            <span className="kh-shape-box">{SHAPES[idx % 4]}</span>
            <span style={{ flex: 1, lineHeight: 1.28 }}>
              {hidden
                ? hiddenIndices.length === 1
                  ? '— Scouted —'
                  : '— 50/50 —'
                : <RichQuizText text={opt} flagSize={26} />}
            </span>
            {selected && (
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(0,0,0,0.28)',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                }}
              >
                PICKED
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

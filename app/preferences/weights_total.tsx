'use client';
// Shows the five weights' running total as Dane types, and stops the browser
// sending a total that is not 100, so the lists he typed are not lost to a
// refused save. The server checks again (lib/preferences.ts): this is only a
// convenience, never the rule.
import { useEffect, useRef, useState } from 'react';

export function WeightsTotal({ names }: { names: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    const form = ref.current?.closest('form');
    if (!form) return;
    const inputs = names
      .map((n) => form.elements.namedItem(n))
      .filter((el): el is HTMLInputElement => el instanceof HTMLInputElement);
    const update = () => {
      const sum = inputs.reduce((s, el) => s + (Number(el.value) || 0), 0);
      setTotal(sum);
      const msg = sum === 100 ? '' : `The five weights add up to ${sum}; they must add up to 100.`;
      inputs[0]?.setCustomValidity(msg);
    };
    update();
    form.addEventListener('input', update);
    return () => form.removeEventListener('input', update);
  }, [names]);

  // Two cells of the weights' grid: the label in the labels' column, the running total under the boxes.
  const bad = total !== null && total !== 100;
  return (
    <>
      <span className={bad ? 'field-label error-text' : 'field-label'}>Total</span>
      <span ref={ref} aria-live="polite" className={bad ? 'total-line error-text' : 'total-line'}>
        {total === null ? null : total === 100 ? '100' : `${total} (must be 100)`}
      </span>
    </>
  );
}

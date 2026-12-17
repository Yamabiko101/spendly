import { useSearchParams } from 'react-router';
import { currentMonth } from '../utils/dates.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * The selected month lives in the URL (?month=2026-10), so a reload or a shared link
 * keeps it. Returns [month, setMonth].
 */
export function useMonthParam() {
  const [params, setParams] = useSearchParams();
  const value = params.get('month');
  const month = value && MONTH_PATTERN.test(value) ? value : currentMonth();

  const setMonth = (next) => {
    setParams(
      (previous) => {
        const copy = new URLSearchParams(previous);
        if (next === currentMonth()) copy.delete('month');
        else copy.set('month', next);
        copy.delete('page');
        return copy;
      },
      { replace: true },
    );
  };

  return [month, setMonth];
}

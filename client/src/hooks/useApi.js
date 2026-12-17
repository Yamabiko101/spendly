import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Loads data from the API and reloads when `deps` change.
 *
 *   const { data, error, loading, reload } = useApi(() => budgetsApi.list(month), [month]);
 *
 * - If deps change before the answer arrives, the old answer is ignored
 *   (otherwise a slow old request could overwrite newer data).
 * - reload() loads again without clearing the current data (no flicker).
 */
export function useApi(load, deps) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loadRef.current();
      if (id === requestId.current) setData(result);
    } catch (err) {
      if (id === requestId.current) setError(err);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, reload: run, setData };
}

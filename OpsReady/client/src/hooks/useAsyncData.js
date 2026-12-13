import { useCallback, useEffect, useState } from 'react';
import { getErrorMessage } from '../services/api';

export function useAsyncData(fetcher, fallbackError = 'Unable to load data.', enabled = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError('');
    setTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    let active = true;

    Promise.resolve()
      .then(() => fetcher())
      .then((result) => {
        if (active) {
          setData(result);
          setError('');
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(getErrorMessage(err, fallbackError));
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [fetcher, fallbackError, enabled, tick]);

  return { data, setData, loading, error, setError, reload };
}

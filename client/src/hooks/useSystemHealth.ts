import { useCallback, useEffect, useState } from 'react';
import { fetchSystemHealth } from '../services/api';
import { SystemHealthResponse } from '../types';

interface SystemHealthState {
  data: SystemHealthResponse | null;
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useSystemHealth(): SystemHealthState {
  const [data, setData] = useState<SystemHealthResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState<number>(0);

  const refresh = useCallback(() => {
    setTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchSystemHealth(controller.signal)
      .then((res) => {
        setData(res);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message = err instanceof Error ? err.message : 'Unable to reach backend API';
        setError(message);
        setData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [tick]);

  return { data, loading, error, refresh };
}

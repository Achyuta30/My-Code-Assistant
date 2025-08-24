import { useState, useEffect, useRef, useCallback } from 'react';

interface UseApiOptions {
  immediate?: boolean;
}

export function useApi<T>(
  apiCall: () => Promise<T>,
  deps: React.DependencyList = [],
  options: UseApiOptions = { immediate: true }
) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(options.immediate ?? true);
  const [error, setError] = useState<string | null>(null);

  const execute = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiCall();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (options.immediate) {
      execute();
    }
  }, deps);

  const refetch = () => execute();

  return {
    data,
    loading,
    error,
    execute,
    refetch,
  };
}

export function useAsyncOperation<T = any, R = any>(): {
  loading: boolean;
  error: string | null;
  execute: (operation: (args: T) => Promise<R>, args: T) => Promise<R | null>;
  reset: () => void;
} {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const execute = useCallback(async (
    operation: (args: T) => Promise<R>,
    args: T
  ): Promise<R | null> => {
    // Stop any ongoing request before starting new one
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    try {
      setLoading(true);
      setError(null);

      // Create controller to handle request cancellation
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      const result = await operation(args);
      
      // Skip processing if request was cancelled
      if (abortController.signal.aborted) {
        return null;
      }

      return result;
    } catch (err) {
      // Do not show error if user cancelled request
      if (err instanceof Error && err.name === 'AbortError') {
        return null;
      }
      
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    // Stop any requests still in progress
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    // Cancel request timeout timer
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }

    setLoading(false);
    setError(null);
  }, []);

  // Cancel requests when component remove
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  return { loading, error, execute, reset };
}
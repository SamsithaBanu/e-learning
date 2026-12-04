import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@/lib/errors';

/**
 * Runs an async loader on mount (and whenever deps change).
 * Returns { data, setData, loading, error, reload }.
 */
export default function useAsync(loader, deps = []) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const requestId = useRef(0);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const run = useCallback(loader, deps);

    const reload = useCallback(async ({ silent = false } = {}) => {
        const id = ++requestId.current;
        if (!silent) setLoading(true);
        setError(null);
        try {
            const result = await run();
            if (id === requestId.current) setData(result);
        } catch (err) {
            if (id === requestId.current) setError(getErrorMessage(err));
        } finally {
            if (id === requestId.current) setLoading(false);
        }
    }, [run]);

    useEffect(() => {
        reload();
    }, [reload]);

    return { data, setData, loading, error, reload };
}

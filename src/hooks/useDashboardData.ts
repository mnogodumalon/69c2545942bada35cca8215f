import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Artikelerfassung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [artikelerfassung, setArtikelerfassung] = useState<Artikelerfassung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [artikelerfassungData] = await Promise.all([
        LivingAppsService.getArtikelerfassung(),
      ]);
      setArtikelerfassung(artikelerfassungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Silent background refresh (no loading state change → no flicker)
  useEffect(() => {
    async function silentRefresh() {
      try {
        const [artikelerfassungData] = await Promise.all([
          LivingAppsService.getArtikelerfassung(),
        ]);
        setArtikelerfassung(artikelerfassungData);
      } catch {
        // silently ignore — stale data is better than no data
      }
    }
    function handleRefresh() { void silentRefresh(); }
    window.addEventListener('dashboard-refresh', handleRefresh);
    return () => window.removeEventListener('dashboard-refresh', handleRefresh);
  }, []);

  return { artikelerfassung, setArtikelerfassung, loading, error, fetchAll };
}
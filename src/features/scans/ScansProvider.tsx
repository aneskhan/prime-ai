import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';

import type { AnalysisResult } from '../analysis/types';
import {
  countScansSince,
  deleteAllScans,
  deleteScan,
  insertScan,
  listScans,
  type ScanRecord,
} from './repository';

interface ScansApi {
  scans: ScanRecord[];
  loading: boolean;
  /** Most recent scan, or null before the first one. */
  latest: ScanRecord | null;
  /** Score change against the previous scan, or null when there is only one. */
  scoreDelta: number | null;
  save(result: AnalysisResult): Promise<ScanRecord>;
  remove(id: number): Promise<void>;
  removeAll(): Promise<void>;
  countSince(since: number): Promise<number>;
  refresh(): Promise<void>;
}

const ScansContext = createContext<ScansApi | null>(null);

export function ScansProvider({ children }: { children: React.ReactNode }) {
  const db = useSQLiteContext();
  const [scans, setScans] = useState<ScanRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const rows = await listScans(db);
    setScans(rows);
    setLoading(false);
  }, [db]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save = useCallback(
    async (result: AnalysisResult) => {
      const record = await insertScan(db, result);
      // Prepend rather than refetch: the list is sorted by capture time and the
      // new scan is always the newest.
      setScans((current) => [record, ...current]);
      return record;
    },
    [db],
  );

  const remove = useCallback(
    async (id: number) => {
      await deleteScan(db, id);
      setScans((current) => current.filter((scan) => scan.id !== id));
    },
    [db],
  );

  const removeAll = useCallback(async () => {
    await deleteAllScans(db);
    setScans([]);
  }, [db]);

  const countSince = useCallback((since: number) => countScansSince(db, since), [db]);

  const value = useMemo<ScansApi>(() => {
    const [latest, previous] = scans;
    return {
      scans,
      loading,
      latest: latest ?? null,
      scoreDelta:
        latest && previous
          ? Math.round((latest.primeScore - previous.primeScore) * 10) / 10
          : null,
      save,
      remove,
      removeAll,
      countSince,
      refresh,
    };
  }, [scans, loading, save, remove, removeAll, countSince, refresh]);

  return <ScansContext.Provider value={value}>{children}</ScansContext.Provider>;
}

export function useScans(): ScansApi {
  const value = useContext(ScansContext);
  if (!value) throw new Error('useScans must be used inside <ScansProvider>.');
  return value;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'prime-ai/entitlement/v1';

/** Free-tier allowance, matching the freemium tier in the product plan. */
export const FREE_SCANS_PER_MONTH = 4;

/** Sections the paid tier unlocks. */
export type PremiumFeature =
  | 'advancedAnalytics'
  | 'aiRecommendations'
  | 'trainingPlans'
  | 'progressReports'
  | 'scanComparison';

interface Entitlement {
  active: boolean;
  /** Epoch millis; null for a non-expiring local unlock. */
  expiresAt: number | null;
}

const INACTIVE: Entitlement = { active: false, expiresAt: null };

interface PremiumApi {
  isPremium: boolean;
  expiresAt: number | null;
  loading: boolean;
  /**
   * True while no store SDK is wired up. The paywall surfaces this so nobody
   * mistakes the local toggle for a working purchase flow.
   */
  storeConfigured: boolean;
  has(feature: PremiumFeature): boolean;
  purchase(): Promise<void>;
  restore(): Promise<void>;
  /** Development affordance behind the same API as a real purchase. */
  setLocalOverride(active: boolean): Promise<void>;
}

const PremiumContext = createContext<PremiumApi | null>(null);

/**
 * Entitlement state lives behind this provider so swapping the local stub for
 * RevenueCat or StoreKit 2 touches exactly one file. Every gated surface asks
 * `has(feature)` rather than reading a boolean flag directly.
 */
export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [entitlement, setEntitlement] = useState<Entitlement>(INACTIVE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        try {
          const parsed = JSON.parse(raw) as Entitlement;
          const expired = parsed.expiresAt != null && parsed.expiresAt < Date.now();
          setEntitlement(expired ? INACTIVE : parsed);
        } catch {
          setEntitlement(INACTIVE);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback(async (next: Entitlement) => {
    setEntitlement(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const value = useMemo<PremiumApi>(() => {
    const isPremium = entitlement.active;
    return {
      isPremium,
      expiresAt: entitlement.expiresAt,
      loading,
      storeConfigured: false,
      has: () => isPremium,
      // Replace both of these with the store SDK's purchase/restore calls; the
      // rest of the app needs no changes.
      purchase: () => persist({ active: true, expiresAt: null }),
      restore: () => persist(entitlement),
      setLocalOverride: (active) => persist(active ? { active: true, expiresAt: null } : INACTIVE),
    };
  }, [entitlement, loading, persist]);

  return <PremiumContext.Provider value={value}>{children}</PremiumContext.Provider>;
}

export function usePremium(): PremiumApi {
  const value = useContext(PremiumContext);
  if (!value) throw new Error('usePremium must be used inside <PremiumProvider>.');
  return value;
}

/** First instant of the current calendar month, for the free allowance window. */
export function startOfMonth(now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

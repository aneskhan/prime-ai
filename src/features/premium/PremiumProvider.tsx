import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import type PurchasesType from 'react-native-purchases';
import type { CustomerInfo } from 'react-native-purchases';

const STORAGE_KEY = 'prime-ai/entitlement/v1';

/** RevenueCat entitlement identifier — must match the dashboard exactly. */
const ENTITLEMENT_ID = 'premium';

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

/**
 * API keys live in app.json `extra.revenueCat`. While they are empty the
 * provider stays in local-stub mode: the paywall says so and `setLocalOverride`
 * lets the UI be reviewed. Paste real keys and rebuild to go live — nothing
 * else in the app changes.
 */
function resolveApiKey(): string | null {
  const keys = Constants.expoConfig?.extra?.revenueCat as
    | { androidApiKey?: string; iosApiKey?: string }
    | undefined;
  const key = Platform.OS === 'ios' ? keys?.iosApiKey : keys?.androidApiKey;
  return key && key.length > 0 ? key : null;
}

/**
 * Loaded lazily so the JS bundle still runs on a dev client built before the
 * RevenueCat native module was added (the key check gates every call anyway).
 */
function loadPurchases(): typeof PurchasesType {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  return require('react-native-purchases').default as typeof PurchasesType;
}

function entitlementFromCustomerInfo(info: CustomerInfo): Entitlement {
  const active = info.entitlements.active[ENTITLEMENT_ID];
  if (!active) return INACTIVE;
  return {
    active: true,
    expiresAt: active.expirationDate ? Date.parse(active.expirationDate) : null,
  };
}

interface PremiumApi {
  isPremium: boolean;
  expiresAt: number | null;
  loading: boolean;
  /**
   * True once the store SDK is configured with a real API key. While false the
   * paywall surfaces that purchases are a local stub.
   */
  storeConfigured: boolean;
  /** Localized price of the subscription package, e.g. "1 990 ₸/month". */
  priceString: string | null;
  has(feature: PremiumFeature): boolean;
  /** Resolves true when the entitlement is active afterwards. */
  purchase(): Promise<boolean>;
  restore(): Promise<boolean>;
  /** Development affordance behind the same API as a real purchase. */
  setLocalOverride(active: boolean): Promise<void>;
}

const PremiumContext = createContext<PremiumApi | null>(null);

/**
 * Entitlement state lives behind this provider so the store integration
 * touches exactly one file. Every gated surface asks `has(feature)` rather
 * than reading a boolean flag directly.
 */
export function PremiumProvider({ children }: { children: React.ReactNode }) {
  const [entitlement, setEntitlement] = useState<Entitlement>(INACTIVE);
  const [loading, setLoading] = useState(true);
  const [priceString, setPriceString] = useState<string | null>(null);

  const apiKey = useMemo(resolveApiKey, []);
  const storeConfigured = apiKey != null;

  // Local-stub mode: entitlement persists in AsyncStorage.
  useEffect(() => {
    if (storeConfigured) return;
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
  }, [storeConfigured]);

  // Store mode: RevenueCat owns the entitlement; we mirror its customer info.
  useEffect(() => {
    if (!storeConfigured) return;
    let active = true;

    let Purchases: typeof PurchasesType;
    try {
      Purchases = loadPurchases();
      Purchases.configure({ apiKey });
    } catch {
      // Native module missing (dev client predates it) — behave like the stub.
      setLoading(false);
      return;
    }

    const onCustomerInfo = (info: CustomerInfo) => {
      if (active) setEntitlement(entitlementFromCustomerInfo(info));
    };
    Purchases.addCustomerInfoUpdateListener(onCustomerInfo);

    Purchases.getCustomerInfo()
      .then(onCustomerInfo)
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });

    Purchases.getOfferings()
      .then((offerings) => {
        const pkg = offerings.current?.availablePackages[0];
        if (active && pkg) setPriceString(pkg.product.priceString);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      Purchases.removeCustomerInfoUpdateListener(onCustomerInfo);
    };
  }, [storeConfigured, apiKey]);

  const persistLocal = useCallback(async (next: Entitlement) => {
    setEntitlement(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const value = useMemo<PremiumApi>(() => {
    const isPremium = entitlement.active;

    const purchase = async (): Promise<boolean> => {
      if (!storeConfigured) {
        await persistLocal({ active: true, expiresAt: null });
        return true;
      }
      const Purchases = loadPurchases();
      // Both a fetch failure and an empty offering mean the same thing to the
      // user: there is nothing to buy yet. Tagged so the paywall can localize.
      const offerings = await Purchases.getOfferings().catch(() => {
        throw new Error('storeNotReady');
      });
      const pkg = offerings.current?.availablePackages[0];
      if (!pkg) throw new Error('storeNotReady');
      try {
        const { customerInfo } = await Purchases.purchasePackage(pkg);
        const next = entitlementFromCustomerInfo(customerInfo);
        setEntitlement(next);
        return next.active;
      } catch (error) {
        // The user closing the payment sheet is not an error.
        if ((error as { userCancelled?: boolean }).userCancelled) return false;
        throw error;
      }
    };

    const restore = async (): Promise<boolean> => {
      if (!storeConfigured) return isPremium;
      const Purchases = loadPurchases();
      const info = await Purchases.restorePurchases();
      const next = entitlementFromCustomerInfo(info);
      setEntitlement(next);
      return next.active;
    };

    return {
      isPremium,
      expiresAt: entitlement.expiresAt,
      loading,
      storeConfigured,
      priceString,
      has: () => isPremium,
      purchase,
      restore,
      setLocalOverride: (active) =>
        persistLocal(active ? { active: true, expiresAt: null } : INACTIVE),
    };
  }, [entitlement, loading, storeConfigured, priceString, persistLocal]);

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

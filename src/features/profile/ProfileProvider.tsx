import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ScanSubject, Sex } from '../analysis/types';

const STORAGE_KEY = 'prime-ai/profile/v1';

export interface Profile {
  name: string;
  sex: Sex;
  /** Null until the user supplies it — the scan cannot run without it. */
  heightCm: number | null;
  weightKg: number | null;
  birthYear: number | null;
  onboardingCompleted: boolean;
}

const DEFAULT_PROFILE: Profile = {
  name: '',
  sex: 'male',
  heightCm: null,
  weightKg: null,
  birthYear: null,
  onboardingCompleted: false,
};

/** Guards against a corrupted or older stored shape. */
function parseProfile(raw: string | null): Profile {
  if (!raw) return DEFAULT_PROFILE;
  try {
    const parsed = JSON.parse(raw) as Partial<Profile>;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : DEFAULT_PROFILE.name,
      sex: parsed.sex === 'female' ? 'female' : 'male',
      heightCm: isSaneHeight(parsed.heightCm) ? parsed.heightCm : null,
      weightKg: typeof parsed.weightKg === 'number' && parsed.weightKg > 0 ? parsed.weightKg : null,
      birthYear: typeof parsed.birthYear === 'number' ? parsed.birthYear : null,
      onboardingCompleted: parsed.onboardingCompleted === true,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function isSaneHeight(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 120 && value <= 230;
}

interface ProfileApi {
  profile: Profile;
  loading: boolean;
  update(patch: Partial<Profile>): Promise<void>;
  /** The scan inputs, or null while height is missing. */
  subject: ScanSubject | null;
}

const ProfileContext = createContext<ProfileApi | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        setProfile(parseProfile(raw));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback(async (patch: Partial<Profile>) => {
    // Write through the setter so concurrent edits from different screens
    // cannot resurrect a stale snapshot.
    let next: Profile = DEFAULT_PROFILE;
    setProfile((current) => {
      next = { ...current, ...patch };
      return next;
    });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const value = useMemo<ProfileApi>(
    () => ({
      profile,
      loading,
      update,
      subject: isSaneHeight(profile.heightCm)
        ? {
            sex: profile.sex,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg ?? undefined,
            birthYear: profile.birthYear ?? undefined,
          }
        : null,
    }),
    [profile, loading, update],
  );

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileApi {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile must be used inside <ProfileProvider>.');
  return value;
}

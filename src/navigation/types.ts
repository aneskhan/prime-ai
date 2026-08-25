import type { NavigatorScreenParams } from '@react-navigation/native';

export type TabParamList = {
  Home: undefined;
  Analysis: undefined;
  /** Never rendered: pressing it opens the scan flow. */
  ScanTab: undefined;
  Progress: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Tabs: NavigatorScreenParams<TabParamList>;
  Scan: undefined;
  /** `scanId` omitted means "the most recent scan". */
  Result: { scanId?: number } | undefined;
  Proportions: { scanId?: number } | undefined;
  Recommendations: { scanId?: number } | undefined;
  ScanGuide: undefined;
  Paywall: { feature?: string } | undefined;
  EditProfile: undefined;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}

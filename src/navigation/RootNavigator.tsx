import React from 'react';
import { Platform } from 'react-native';
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
  type Theme as NavTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n';
import { useProfile } from '../features/profile/ProfileProvider';
import { HomeScreen } from '../screens/HomeScreen';
import { ScanScreen } from '../screens/ScanScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { ProportionsScreen } from '../screens/ProportionsScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { EditProfileScreen } from '../screens/EditProfileScreen';
import { RecommendationsScreen } from '../screens/RecommendationsScreen';
import { PaywallScreen } from '../screens/PaywallScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { TabBar } from './TabBar';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

/** The Analysis tab is the latest result, so it needs no route params. */
function AnalysisTabScreen() {
  return <ResultScreen embedded />;
}

function Tabs() {
  const { t } = useI18n();

  return (
    <Tab.Navigator
      // Headers are rendered per screen so one implementation covers both
      // platforms and the camera flow can go fully edge to edge.
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t.tabs.home }} />
      <Tab.Screen name="Analysis" component={AnalysisTabScreen} options={{ title: t.tabs.analysis }} />
      <Tab.Screen
        name="ScanTab"
        component={HomeScreen}
        options={{ title: t.tabs.scan }}
        listeners={({ navigation }) => ({
          tabPress: (event) => {
            // Not a tab: the scan is a full-screen flow pushed on the root stack.
            event.preventDefault();
            navigation.getParent()?.navigate('Scan');
          },
        })}
      />
      <Tab.Screen name="Progress" component={ProgressScreen} options={{ title: t.tabs.progress }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t.tabs.profile }} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const theme = useTheme();
  const { profile, loading } = useProfile();

  const navTheme: NavTheme = {
    ...(theme.scheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.scheme === 'dark' ? DarkTheme : DefaultTheme).colors,
      primary: theme.colors.accent,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
    },
  };

  if (loading) return null;

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        // The entry point is chosen once, rather than adding and removing the
        // onboarding route as the flag flips — which would unmount a screen
        // while it is still navigating away from itself.
        initialRouteName={profile.onboardingCompleted ? 'Tabs' : 'Onboarding'}
        screenOptions={{
          headerShown: false,
          // Matches each platform's own back affordance: an edge swipe on iOS,
          // the system back gesture and a fade on Android.
          gestureEnabled: Platform.OS === 'ios',
          animation: Platform.OS === 'ios' ? 'slide_from_right' : 'fade_from_bottom',
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="Tabs" component={Tabs} />

        <Stack.Screen
          name="Scan"
          component={ScanScreen}
          options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
        />
        <Stack.Screen name="Result" component={ResultScreen} />
        <Stack.Screen name="Proportions" component={ProportionsScreen} />
        <Stack.Screen name="Recommendations" component={RecommendationsScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen
          name="Paywall"
          component={PaywallScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

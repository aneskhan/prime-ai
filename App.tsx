import 'react-native-gesture-handler';

import React, { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider } from 'expo-sqlite';
import * as SplashScreen from 'expo-splash-screen';

import { ThemeProvider, useTheme } from './src/theme/ThemeProvider';
import { I18nProvider } from './src/i18n';
import { ProfileProvider } from './src/features/profile/ProfileProvider';
import { PremiumProvider } from './src/features/premium/PremiumProvider';
import { ScansProvider } from './src/features/scans/ScansProvider';
import { DATABASE_NAME, migrate } from './src/features/scans/db';
import { RootNavigator } from './src/navigation/RootNavigator';

void SplashScreen.preventAutoHideAsync();

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <Shell />
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function Shell() {
  const theme = useTheme();
  const [ready, setReady] = useState(false);

  const onReady = useCallback(() => {
    setReady(true);
    void SplashScreen.hideAsync();
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]} onLayout={onReady}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <SQLiteProvider
        databaseName={DATABASE_NAME}
        onInit={migrate}
        useSuspense={false}
        // A corrupt or unmigratable database must not brick the app on launch.
        onError={(error) => console.error('SQLite failed to open', error)}
      >
        <ProfileProvider>
          <PremiumProvider>
            <ScansProvider>{ready ? <RootNavigator /> : <Splash />}</ScansProvider>
          </PremiumProvider>
        </ProfileProvider>
      </SQLiteProvider>
    </View>
  );
}

function Splash() {
  const theme = useTheme();
  return (
    <View style={[styles.splash, { backgroundColor: theme.colors.background }]}>
      <ActivityIndicator color={theme.colors.accent} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

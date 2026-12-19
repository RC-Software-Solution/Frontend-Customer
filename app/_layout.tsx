import React, { useEffect } from 'react'
import { View } from 'react-native'
import { Stack, type ErrorBoundaryProps } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { Provider } from 'react-redux'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { store } from '@/store'
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/services';
import { TokenUtils } from '@/services/utils/token.utils';
import { API_CONFIG } from '@/services/config/api.config';
import { EmptyState } from '@/components/ui/EmptyState';
import { AppButton } from '@/components/ui/AppButton';
import { VersionGate } from '@/components/VersionGate';
import { useOtaUpdates } from '@/services/updates/ota';
import { useFonts, Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold } from '@expo-google-fonts/nunito';
import { initSentry, reportError } from '@/services/monitoring/sentry';

// Error and crash reporting, before anything renders. Does nothing unless EXPO_PUBLIC_SENTRY_DSN was set at build time.
initSentry();

// Keep the splash screen up until the saved session has been checked
SplashScreen.preventAutoHideAsync();

const RootNavigator = () => {
  const { isAuthenticated, loading, hasSeenIntro } = useAuth();
  const [fontsLoaded, fontError] = useFonts({ Nunito_400Regular, Nunito_600SemiBold, Nunito_700Bold });
  // A font failure must not trap the user on the splash screen: fall back to the system font.
  const ready = !loading && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  // Stack.Protected: routes in a guarded group are unreachable (and redirect) when guard is false.
  // Each group names the route its users go to when the guard flips (log in, log out). expo-router 58.1 wants a
  // route of this Stack there ({ name }), not a link: with a link, or with none, the screen stayed blank after
  // signing in, because index's <Redirect> no longer runs when the guard sends the user back to it.
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />

      <Stack.Protected
        guard={isAuthenticated}
        redirectTo={{ name: hasSeenIntro ? '(routes)/login/index' : '(routes)/onboarding/index' }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(routes)/cart/index" />
        <Stack.Screen name="(routes)/menu/index" />
        <Stack.Screen name="(routes)/order-history/index" />
      </Stack.Protected>

      <Stack.Protected guard={!isAuthenticated} redirectTo={{ name: '(tabs)' }}>
        <Stack.Screen name="(routes)/onboarding/index" />
        <Stack.Screen name="(routes)/welcome-intro/index" />
        <Stack.Screen name="(routes)/login/index" />
        <Stack.Screen name="(routes)/login/forgot-password" />
        <Stack.Screen name="(routes)/login/reset-password" />
        <Stack.Screen name="(routes)/sign-up/index" />
        <Stack.Screen name="(routes)/sign-up/signUpSecond" />
        <Stack.Screen name="(routes)/verifyAccount/index" />
      </Stack.Protected>
    </Stack>
  );
}

// Replaces the whole tree after a render error, so it must not need the providers (they may be what failed).
// "Sign out" is the way out of a crash that repeats for the saved session on every launch.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    SplashScreen.hideAsync(); // the error may have happened before the splash was hidden
  }, []);

  useEffect(() => {
    reportError(error); // to Sentry, when it is on
  }, [error]);

  const signOut = async () => {
    await Promise.all([
      TokenUtils.clearTokens(),
      AsyncStorage.removeItem(API_CONFIG.STORAGE_KEYS.USER_DATA).catch(() => {}),
    ]);
    await retry();
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
      <EmptyState
        tone="error"
        icon="alert-circle-outline"
        title="Something went wrong"
        message="The app hit an unexpected problem."
        actionLabel="Try again"
        onAction={retry}
      />
      <AppButton title="Sign out" variant="secondary" onPress={signOut} />
    </View>
  );
}

const RootLayout = () => {
  useOtaUpdates();
  return (
    <SafeAreaProvider>
      {/* Outside the store and auth: an unsupported version is blocked whether or not anyone is signed in. */}
      <VersionGate>
        <Provider store={store}>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </Provider>
      </VersionGate>
    </SafeAreaProvider>
  );
};

export default RootLayout

import '@/i18n';

import { DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';

import { Colors } from '@/constants/theme';
import { useProfileSync } from '@/features/profile/use-profile-sync';
import { selectHasCompletedOnboarding, useSettingsStore } from '@/stores/settings-store';

export { ErrorBoundary } from 'expo-router';

const NAVIGATION_THEME: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.primaryStrong,
    background: Colors.background,
    card: Colors.background,
    text: Colors.text,
    border: Colors.border,
    notification: Colors.dangerStrong,
  },
};

export default function RootLayout() {
  const hasCompletedOnboarding = useSettingsStore(selectHasCompletedOnboarding);
  const { t } = useTranslation();
  useProfileSync();

  return (
    <ThemeProvider value={NAVIGATION_THEME}>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!hasCompletedOnboarding}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>

        <Stack.Protected guard={hasCompletedOnboarding}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="check-in"
            options={{
              presentation: 'modal',
              headerShown: true,
              title: '',
              // The screen has its own close button.
              headerBackVisible: false,
              headerLeft: () => null,
              headerShadowVisible: false,
              headerStyle: { backgroundColor: Colors.background },
              headerTintColor: Colors.text,
            }}
          />
          <Stack.Screen
            name="report"
            options={{
              headerShown: true,
              title: t('heartReport.title'),
              headerShadowVisible: false,
              headerStyle: { backgroundColor: Colors.background },
              headerTintColor: Colors.text,
              headerBackButtonDisplayMode: 'minimal',
            }}
          />
          <Stack.Screen
            name="segment/[id]"
            options={{
              headerShown: true,
              title: t('doctor.segmentTitle'),
              headerShadowVisible: false,
              headerStyle: { backgroundColor: Colors.background },
              headerTintColor: Colors.text,
              headerBackButtonDisplayMode: 'minimal',
            }}
          />
        </Stack.Protected>

        {/* Always reachable, including before onboarding is finished. */}
        <Stack.Screen
          name="sos"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: t('sos.title'),
            headerShadowVisible: false,
            headerStyle: { backgroundColor: Colors.background },
            headerTintColor: Colors.text,
          }}
        />
        {/* Opened from Get Help as well, so it is a modal and also reachable before onboarding. */}
        <Stack.Screen
          name="hospitals"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: t('hospitals.title'),
            headerShadowVisible: false,
            headerStyle: { backgroundColor: Colors.background },
            headerTintColor: Colors.text,
          }}
        />
      </Stack>
    </ThemeProvider>
  );
}

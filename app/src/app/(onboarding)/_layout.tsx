import { Stack } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';
import { GetHelpButton } from '@/features/emergency/components/get-help-button';

export const unstable_settings = {
  initialRouteName: 'language',
};

export default function OnboardingLayout() {
  return (
    <Stack
      screenOptions={{
        title: '',
        headerShadowVisible: false,
        headerStyle: { backgroundColor: Colors.background },
        headerTintColor: Colors.text,
        headerBackButtonDisplayMode: 'minimal',
        // Emergency help must never be hidden behind setup.
        headerRight: () => (
          <View style={styles.headerRight}>
            <GetHelpButton />
          </View>
        ),
      }}>
      <Stack.Screen name="language" />
      <Stack.Screen name="welcome" />
      <Stack.Screen name="about" />
      <Stack.Screen name="health" />
      <Stack.Screen name="care-note" />
      <Stack.Screen name="medicines" />
      <Stack.Screen name="contacts" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  // Native headers inset their items; the web header does not.
  headerRight: {
    marginRight: Platform.OS === 'web' ? Spacing.lg : 0,
  },
});

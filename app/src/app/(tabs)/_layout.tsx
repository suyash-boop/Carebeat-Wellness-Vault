import { Tabs } from 'expo-router/js-tabs';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { CareTabBar } from '@/components/navigation/care-tab-bar';
import { TabHeader } from '@/components/navigation/tab-header';
import { VoicePanel } from '@/features/assistant/components/voice-panel';
import { VoiceAssistantProvider } from '@/features/assistant/voice-assistant-context';

/**
 * JS tabs with a custom bar (not native tabs): the design needs a floating bar
 * with a prominent centre voice-assistant button, which system tab bars cannot render.
 */
export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <VoiceAssistantProvider>
      <View style={styles.root}>
        <Tabs
          tabBar={(props) => <CareTabBar {...props} />}
          screenOptions={{
            header: ({ options, route }) => (
              <TabHeader
                title={
                  typeof options.headerTitle === 'string'
                    ? options.headerTitle
                    : (options.title ?? '')
                }
                brand={route.name === 'index'}
              />
            ),
          }}>
          {/* Home draws its own header (avatar, greeting, Get Help). */}
          <Tabs.Screen name="index" options={{ title: t('tabs.home'), headerShown: false }} />
          <Tabs.Screen name="ecg" options={{ title: t('tabs.ecg') }} />
          <Tabs.Screen name="care" options={{ title: t('tabs.care') }} />
          <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
        </Tabs>
        {/* The voice conversation floats above whichever tab is open. */}
        <VoicePanel />
      </View>
    </VoiceAssistantProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';

import { HeaderCloseButton } from '@/components/navigation/header-close-button';
import { AppText } from '@/components/ui/app-text';
import { Colors, Elevation, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { ChatBubble } from '@/features/assistant/components/chat-bubble';
import type { VoicePhase } from '@/features/assistant/use-voice-assistant';
import { useVoiceAssistantContext } from '@/features/assistant/voice-assistant-context';

const PHASE_KEYS = {
  idle: 'assistant.tapToTalk',
  listening: 'assistant.listening',
  transcribing: 'assistant.transcribing',
  thinking: 'assistant.thinking',
  speaking: 'assistant.speaking',
} as const satisfies Record<VoicePhase, string>;

/** Five bars that rise with the patient's voice while listening. */
function LevelBars({ level, active }: { level: number; active: boolean }) {
  return (
    <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no">
      {[0.5, 0.8, 1, 0.8, 0.5].map((weight, index) => (
        <View
          key={index}
          style={[styles.bar, { height: active ? 6 + Math.round(level * weight * 18) : 6 }]}
        />
      ))}
    </View>
  );
}

/**
 * The conversation, floating just above the tab bar on whatever screen the
 * patient is on: what CareBeat heard and what it answered (also spoken).
 */
export function VoicePanel() {
  const { t } = useTranslation();
  const { open, phase, turns, notice, level, retry, close, tabBarHeight } =
    useVoiceAssistantContext();
  const scrollRef = useRef<ScrollView>(null);

  if (!open) return null;

  return (
    <View
      style={[styles.container, { bottom: tabBarHeight + Spacing.sm }]}
      pointerEvents="box-none">
      <View style={[styles.panel, Elevation]} accessibilityViewIsModal={false}>
        <View style={styles.header}>
          <LevelBars level={level} active={phase === 'listening'} />
          <AppText
            variant="bodyStrong"
            style={styles.status}
            accessibilityLiveRegion="polite"
            numberOfLines={1}>
            {t(PHASE_KEYS[phase])}
          </AppText>
          <HeaderCloseButton onPress={close} />
        </View>

        {turns.length > 0 ? (
          <ScrollView
            ref={scrollRef}
            style={styles.turns}
            contentContainerStyle={styles.turnsContent}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}>
            {turns.map((message) => (
              <ChatBubble key={message.id} message={message} onRetry={retry} />
            ))}
          </ScrollView>
        ) : (
          <AppText color="textMuted">{t('assistant.introBody')}</AppText>
        )}

        {notice ? (
          <AppText color="errorText" accessibilityLiveRegion="polite">
            {t(`assistant.notices.${notice}`)}
          </AppText>
        ) : (
          <AppText variant="caption" color="textMuted">
            {phase === 'listening' ? t('assistant.listeningHint') : t('assistant.disclaimer')}
          </AppText>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: Spacing.md,
  },
  panel: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    maxHeight: 460,
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  status: {
    flex: 1,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 28,
  },
  bar: {
    width: 4,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryStrong,
  },
  turns: {
    flexGrow: 0,
  },
  turnsContent: {
    gap: Spacing.md,
  },
});

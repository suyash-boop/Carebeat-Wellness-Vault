import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import type { AssistantSource } from '@/features/assistant/assistant-api';
import type { ChatMessage } from '@/features/assistant/messages';
import { CONDITIONS, type Condition } from '@/features/profile/schema';
import { ReminderConfirmCard } from '@/features/reminders/components/reminder-confirm-card';

const isCondition = (value: string): value is Condition =>
  (CONDITIONS as readonly string[]).includes(value);

function useSourceLabel() {
  const { t } = useTranslation();
  return (source: AssistantSource): string => {
    switch (source.kind) {
      case 'medicine':
      case 'hospital':
        return source.ref;
      case 'condition':
        return isCondition(source.ref) ? t(`conditions.${source.ref}`) : source.ref;
      case 'care_note':
        return t('ask.sourceCareNote');
      case 'allergies':
        return t('ask.sourceAllergies');
      case 'carepatch':
        return t('ask.sourceCarePatch');
      case 'heart_report':
        return t('ask.sourceHeartReport');
      case 'check_ins':
        return t('ask.sourceCheckIns');
    }
  };
}

type ChatBubbleProps = {
  message: ChatMessage;
  onRetry: (question: string) => void;
};

/** One turn of the voice conversation, shown as text alongside the speech. */
export function ChatBubble({ message, onRetry }: ChatBubbleProps) {
  const { t } = useTranslation();
  const sourceLabel = useSourceLabel();

  if (message.role === 'user') {
    return (
      <View style={[styles.bubble, styles.user]}>
        <AppText>{message.text}</AppText>
      </View>
    );
  }

  if (message.kind === 'emergency') {
    return (
      <View style={[styles.bubble, styles.assistant, styles.emergency]} role="alert">
        <View style={styles.row}>
          <Icon name="emergency" size={22} color={Colors.dangerStrong} />
          <AppText variant="bodyStrong" style={styles.flex}>
            {message.text}
          </AppText>
        </View>
        <Button
          variant="danger"
          icon="phone"
          label={t('ask.openHelp')}
          onPress={() => router.push('/sos')}
        />
      </View>
    );
  }

  const bubble = (
    <View style={[styles.bubble, styles.assistant]} accessibilityLiveRegion="polite">
      <AppText color={message.kind === 'fallback' ? 'textMuted' : 'text'}>{message.text}</AppText>
      {message.kind !== 'fallback' && message.sources.length > 0 ? (
        <AppText variant="caption" color="textMuted">
          {t('ask.basedOn', { sources: message.sources.map(sourceLabel).join(' · ') })}
        </AppText>
      ) : null}
      {message.kind === 'fallback' && message.retryQuestion ? (
        <Button
          variant="secondary"
          label={t('ask.retry')}
          onPress={() => onRetry(message.retryQuestion ?? '')}
        />
      ) : null}
    </View>
  );

  if (message.kind !== 'action') return bubble;
  return (
    <>
      {bubble}
      <ReminderConfirmCard action={message.action} />
    </>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '88%',
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  user: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
    borderBottomRightRadius: Radius.sm,
  },
  assistant: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: Radius.sm,
  },
  emergency: {
    backgroundColor: Colors.dangerSoft,
    borderColor: Colors.danger,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  flex: {
    flex: 1,
  },
});

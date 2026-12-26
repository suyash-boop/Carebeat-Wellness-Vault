import { useRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, MaxContentWidth, Spacing } from '@/constants/theme';

type ScreenProps = {
  children: ReactNode;
  /** Pinned below the scroll area, e.g. a "Continue" button. */
  footer?: ReactNode;
  /**
   * Pad for the bottom safe area. Leave off inside tabs (the tab bar already
   * handles it); turn on for stack/modal screens.
   */
  safeBottom?: boolean;
  /** Keep the newest content in view as it grows (chat-style screens). */
  stickToBottom?: boolean;
};

/** Standard scrollable screen body. Headers are provided by the navigator. */
export function Screen({
  children,
  footer,
  safeBottom = false,
  stickToBottom = false,
}: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const bottomInset = safeBottom ? bottom : 0;
  const scrollRef = useRef<ScrollView>(null);

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}>
      <ScrollView
        ref={scrollRef}
        onContentSizeChange={
          stickToBottom ? () => scrollRef.current?.scrollToEnd({ animated: true }) : undefined
        }
        contentInsetAdjustmentBehavior="never"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[
          styles.content,
          !footer && { paddingBottom: Spacing.xxl + bottomInset },
        ]}>
        <View style={styles.inner}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Spacing.lg + bottomInset }]}>
          <View style={styles.inner}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xl,
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    backgroundColor: Colors.background,
  },
});

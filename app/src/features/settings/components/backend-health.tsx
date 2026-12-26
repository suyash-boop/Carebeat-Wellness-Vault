import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { API_BASE_URL } from '@/lib/api/config';
import { checkBackendHealth, type HealthResult } from '@/lib/api/health';
import { selectionFeedback } from '@/lib/haptics';

/** A quick "is the server reachable from this phone?" check. */
export function BackendHealth() {
  const { t } = useTranslation();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<HealthResult | null>(null);

  const check = async () => {
    selectionFeedback();
    setChecking(true);
    setResult(await checkBackendHealth());
    setChecking(false);
  };

  return (
    <View style={styles.root}>
      <Button
        variant="secondary"
        icon="cloudDone"
        label={t('profile.health.check')}
        loading={checking}
        onPress={() => void check()}
      />
      {result && !checking ? (
        <Animated.View
          entering={FadeIn.duration(200)}
          accessibilityLiveRegion="polite"
          style={[
            styles.result,
            { backgroundColor: result.ok ? Colors.limeSoft : Colors.dangerSoft },
          ]}>
          <Icon
            name={result.ok ? 'check' : 'info'}
            size={20}
            color={result.ok ? Colors.limeStrong : Colors.dangerStrong}
          />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">
              {result.ok
                ? t('profile.health.connected', { ms: result.latencyMs })
                : t(`profile.health.${result.reason}`)}
            </AppText>
            {API_BASE_URL ? (
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {API_BASE_URL}
              </AppText>
            ) : null}
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: Spacing.sm },
  flex: { flex: 1 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
});

import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Icon } from '@/components/ui/icon';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { useProfileStore } from '@/features/profile/profile-store';

/** "2026-10-11" → "11 Oct". */
const dayMonth = (nightOf: string) =>
  new Intl.DateTimeFormat('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(
    new Date(`${nightOf}T00:00:00Z`),
  );

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.figure}>
      <AppText variant="heading">{value}</AppText>
      <AppText variant="label" color="textMuted" align="center" numberOfLines={2}>
        {label}
      </AppText>
    </View>
  );
}

/** Who the clinician is looking at, and the state of their monitoring. */
export function PatientHeader({
  nights,
  lastNightOf,
  awaiting,
}: {
  nights: number;
  lastNightOf: string | undefined;
  awaiting: number;
}) {
  const { t } = useTranslation();
  const basics = useProfileStore((state) => state.basics);
  const health = useProfileStore((state) => state.health);
  const name = basics?.preferredName ?? t('doctor.patient');

  const details = [
    basics ? t('doctor.age', { age: basics.age }) : null,
    basics && basics.sex !== 'prefer_not_to_say' ? t(`sex.${basics.sex}`) : null,
    basics?.bloodGroup ?? null,
  ].filter(Boolean);

  return (
    <View style={styles.card}>
      <View style={styles.badgeRow}>
        <View style={styles.viewBadge}>
          <Icon name="doctor" size={16} color={Colors.primaryStrong} />
          <AppText variant="label">{t('doctor.badge')}</AppText>
        </View>
      </View>

      <View style={styles.identity}>
        <View style={styles.avatar}>
          <AppText variant="title" style={styles.initial}>
            {name.slice(0, 1).toUpperCase()}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="title" numberOfLines={1}>
            {name}
          </AppText>
          {details.length > 0 ? <AppText color="textMuted">{details.join(' · ')}</AppText> : null}
        </View>
      </View>

      {health.conditions.length > 0 ? (
        <View style={styles.chips}>
          {health.conditions.map((condition) => (
            <View key={condition} style={styles.chip}>
              <AppText variant="label">
                {condition === 'heart_attack' && health.heartAttackApproxDate
                  ? `${t(`conditions.${condition}`)} · ${health.heartAttackApproxDate}`
                  : t(`conditions.${condition}`)}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.figures}>
        <Figure value={String(nights)} label={t('doctor.nightsMonitored')} />
        <View style={styles.divider} />
        <Figure value={lastNightOf ? dayMonth(lastNightOf) : '–'} label={t('doctor.lastNight')} />
        <View style={styles.divider} />
        <Figure value={String(awaiting)} label={t('doctor.awaitingCount')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    gap: Spacing.lg,
    padding: Spacing.xl - Spacing.xs,
    borderRadius: Radius.xl,
    backgroundColor: Colors.primary,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  viewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    backgroundColor: Colors.surface,
  },
  identity: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  initial: { color: Colors.primaryStrong },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    backgroundColor: Colors.primarySoft,
  },
  figures: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
  },
  figure: { flex: 1, alignItems: 'center', paddingHorizontal: Spacing.xs },
  divider: { width: 1, backgroundColor: Colors.border },
});

import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Colors, Radius, Spacing, type Accent } from '@/constants/theme';
import { useCheckInStore } from '@/features/check-in/check-in-store';
import { BODY_FEELINGS, URGENT_FEELINGS, type Feeling } from '@/features/check-in/feelings';
import { useProfileStore } from '@/features/profile/profile-store';
import { MEDICINE_SLOTS } from '@/features/profile/schema';

const BODY: readonly Feeling[] = BODY_FEELINGS;

function SectionTitle({ icon, accent, title }: { icon: IconName; accent: Accent; title: string }) {
  return (
    <View style={styles.titleRow}>
      <IconBadge icon={icon} accent={accent} size={36} />
      <AppText variant="heading" accessibilityRole="header" style={styles.flex}>
        {title}
      </AppText>
    </View>
  );
}

/** "14:00" → "2p". */
const shortTime = (time: string) => {
  const hour = Number(time.slice(0, 2));
  return `${hour % 12 || 12}${hour < 12 ? 'a' : 'p'}`;
};

const dayLabel = (day: string) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(`${day}T00:00:00Z`));

/** What the patient reported in the daily check-in, body symptoms first. */
export function SymptomLog() {
  const { t } = useTranslation();
  const byDay = useCheckInStore((state) => state.byDay);
  const days = Object.keys(byDay).sort().reverse();

  return (
    <Card style={styles.card}>
      <SectionTitle icon="symptoms" accent="rose" title={t('doctor.symptomsTitle')} />
      {days.length === 0 ? (
        <AppText color="textMuted">{t('doctor.noSymptoms')}</AppText>
      ) : (
        days.map((day) => {
          const feelings = [...byDay[day]!].sort(
            (a, b) => Number(BODY.includes(b)) - Number(BODY.includes(a)),
          );
          return (
            <View key={day} style={styles.logRow}>
              <AppText variant="label" color="textMuted" style={styles.logDay}>
                {dayLabel(day)}
              </AppText>
              <View style={styles.chips}>
                {feelings.map((feeling) => (
                  <View
                    key={feeling}
                    style={[
                      styles.chip,
                      BODY.includes(feeling) && styles.bodyChip,
                      URGENT_FEELINGS.includes(feeling) && styles.urgentChip,
                    ]}>
                    <AppText variant="label">{t(`checkIn.feelings.${feeling}`)}</AppText>
                  </View>
                ))}
              </View>
            </View>
          );
        })
      )}
    </Card>
  );
}

/** Medicines as the patient entered them, history, allergies and the care note. */
export function CarePlanCard() {
  const { t } = useTranslation();
  const medicines = useProfileStore((state) => state.medicines);
  const health = useProfileStore((state) => state.health);
  const careNote = useProfileStore((state) => state.careNote);

  return (
    <Card style={styles.card}>
      <SectionTitle icon="care" accent="sky" title={t('doctor.medsTitle')} />
      {medicines.length === 0 ? (
        <AppText color="textMuted">{t('doctor.noMeds')}</AppText>
      ) : (
        medicines.map((medicine) => (
          <View key={medicine.id} style={styles.medRow}>
            <View style={styles.flex}>
              <AppText variant="bodyStrong">{medicine.displayName}</AppText>
              {medicine.doseLabel ? (
                <AppText variant="caption" color="textMuted">
                  {medicine.doseLabel}
                </AppText>
              ) : null}
            </View>
            <View style={styles.slots}>
              {MEDICINE_SLOTS.map((slot) => {
                const taken = medicine.slots.includes(slot.id);
                return (
                  <View
                    key={slot.id}
                    accessibilityLabel={taken ? t(`slots.${slot.id}`) : undefined}
                    style={[styles.slot, taken && styles.slotOn]}>
                    <AppText variant="label" color={taken ? 'text' : 'textMuted'}>
                      {shortTime(slot.time)}
                    </AppText>
                  </View>
                );
              })}
            </View>
          </View>
        ))
      )}
      <AppText variant="label" color="textMuted">
        {t('doctor.medsNote')}
      </AppText>

      <View style={styles.divider} />

      <View style={styles.fact}>
        <AppText variant="label" color="textMuted">
          {t('doctor.otherConditions')}
        </AppText>
        <AppText>{health.otherConditions ?? t('doctor.none')}</AppText>
      </View>
      <View style={styles.fact}>
        <AppText variant="label" color="textMuted">
          {t('doctor.allergies')}
        </AppText>
        <AppText>{health.allergies ?? t('doctor.none')}</AppText>
      </View>
      {careNote ? (
        <View style={styles.quote}>
          <Icon name="note" size={18} color={Colors.primaryStrong} />
          <View style={styles.flex}>
            <AppText variant="label" color="textMuted">
              {t('doctor.careNote')}
            </AppText>
            <AppText>{careNote}</AppText>
          </View>
        </View>
      ) : null}
    </Card>
  );
}

const RULE_LABELS = [
  'fast_heart_rate',
  'slow_heart_rate',
  'premature_beats',
  'signal_lost',
] as const;

/** Where every figure comes from, so the clinician can weigh it. */
export function MethodCard() {
  const { t } = useTranslation();
  return (
    <Card tone="surfaceMuted" style={styles.card}>
      <SectionTitle icon="info" accent="neutral" title={t('doctor.methodTitle')} />
      <AppText variant="caption">{t('doctor.methodDevice')}</AppText>
      {RULE_LABELS.map((label) => (
        <View key={label} style={styles.ruleRow}>
          <AppText variant="label" style={styles.ruleName}>
            {t(`doctor.labels.${label}`)}
          </AppText>
          <AppText variant="caption" color="textMuted" style={styles.flex}>
            {t(`doctor.rules.${label}`)}
          </AppText>
        </View>
      ))}
      <AppText variant="caption" color="textMuted">
        {t('doctor.methodNote')}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: Spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  logRow: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  logDay: { width: 84, paddingTop: 4 },
  chips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  chip: {
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    backgroundColor: Colors.surfaceMuted,
  },
  bodyChip: { backgroundColor: Colors.peachSoft },
  urgentChip: { backgroundColor: Colors.dangerSoft },
  medRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  slots: { flexDirection: 'row', gap: 4 },
  slot: {
    width: 26,
    height: 26,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
  },
  slotOn: { backgroundColor: Colors.skySoft },
  divider: { height: 1, backgroundColor: Colors.border },
  fact: { gap: 2 },
  quote: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
  },
  ruleRow: { flexDirection: 'row', gap: Spacing.md },
  ruleName: { width: 110 },
});

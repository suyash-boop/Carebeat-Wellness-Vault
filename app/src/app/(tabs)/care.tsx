import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { type IconName } from '@/components/ui/icon';
import { IconBadge } from '@/components/ui/icon-badge';
import { Screen } from '@/components/ui/screen';
import { Colors, Radius, Spacing, type Accent } from '@/constants/theme';
import { useHospitalsStore } from '@/features/hospitals/hospitals-store';
import { MedicineSchedule } from '@/features/profile/components/medicine-schedule';
import { useProfileStore } from '@/features/profile/profile-store';
import { ReminderList } from '@/features/reminders/components/reminder-list';

function Section({
  icon,
  accent,
  title,
  badge,
  children,
}: {
  icon: IconName;
  accent: Accent;
  title: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <View style={styles.sectionHeader}>
        <IconBadge icon={icon} accent={accent} />
        <AppText variant="heading" accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </AppText>
        {badge ? (
          <View style={styles.badge}>
            <AppText variant="label" color="textMuted">
              {badge}
            </AppText>
          </View>
        ) : null}
      </View>
      {children}
    </Card>
  );
}

export default function CareScreen() {
  const { t } = useTranslation();
  const medicines = useProfileStore((state) => state.medicines);
  const careNote = useProfileStore((state) => state.careNote);
  const health = useProfileStore((state) => state.health);
  const savedHospitals = useHospitalsStore((state) => state.saved);

  const conditionLabels = health.conditions.map((condition) => {
    const label = t(`conditions.${condition}`);
    return condition === 'heart_attack' && health.heartAttackApproxDate
      ? `${label} (${health.heartAttackApproxDate})`
      : label;
  });
  if (health.otherConditions) conditionLabels.push(health.otherConditions);

  return (
    <Screen>
      <Section icon="care" accent="lime" title={t('care.medicinesTitle')}>
        {medicines.length === 0 ? (
          <AppText color="textMuted">{t('care.noMedicines')}</AppText>
        ) : (
          <MedicineSchedule medicines={medicines} />
        )}
      </Section>

      <Section icon="clock" accent="primary" title={t('care.remindersTitle')}>
        <ReminderList />
      </Section>

      <Section
        icon="note"
        accent="primary"
        title={t('care.careNoteTitle')}
        badge={careNote ? t('common.selfReported') : undefined}>
        <AppText color={careNote ? 'text' : 'textMuted'}>
          {careNote ?? t('care.noCareNote')}
        </AppText>
      </Section>

      <Section
        icon="heart"
        accent="rose"
        title={t('care.conditionsTitle')}
        badge={conditionLabels.length > 0 ? t('common.selfReported') : undefined}>
        {conditionLabels.length === 0 ? (
          <AppText color="textMuted">{t('care.noConditions')}</AppText>
        ) : (
          <View style={styles.chips}>
            {conditionLabels.map((label) => (
              <View key={label} style={styles.chip}>
                <AppText variant="caption">{label}</AppText>
              </View>
            ))}
          </View>
        )}
      </Section>

      {health.allergies ? (
        <Section icon="info" accent="peach" title={t('care.allergiesTitle')}>
          <AppText>{health.allergies}</AppText>
        </Section>
      ) : null}

      <Section icon="hospital" accent="sky" title={t('care.hospitalsTitle')}>
        <AppText color="textMuted">
          {savedHospitals
            ? t('care.hospitalsSaved', { count: savedHospitals.hospitals.length })
            : t('care.hospitalsNone')}
        </AppText>
        <Button
          variant="secondary"
          icon="hospital"
          label={savedHospitals ? t('care.hospitalsOpen') : t('care.hospitalsFind')}
          onPress={() => router.push('/hospitals')}
        />
      </Section>

      <AppText variant="caption" color="textMuted" align="center">
        {t('care.editHint')}
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.xs,
  },
  sectionTitle: {
    flex: 1,
  },
  badge: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});

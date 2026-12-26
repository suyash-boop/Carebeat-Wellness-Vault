import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ChipGroup } from '@/components/form/chip-group';
import { TextField } from '@/components/form/text-field';
import { useFormState } from '@/components/form/use-form-state';
import { StepLayout } from '@/features/onboarding/components/step-layout';
import { nextStep } from '@/features/onboarding/steps';
import { useProfileStore } from '@/features/profile/profile-store';
import {
  CONDITIONS,
  healthFormSchema,
  type Health,
  type HealthForm,
} from '@/features/profile/schema';

const STEP = '/health';

function toForm(health: Health): HealthForm {
  return {
    conditions: [...health.conditions],
    heartAttackApproxDate: health.heartAttackApproxDate ?? '',
    otherConditions: health.otherConditions ?? '',
    allergies: health.allergies ?? '',
  };
}

export default function HealthScreen() {
  const { t } = useTranslation();
  const savedHealth = useProfileStore((state) => state.health);
  const saveHealth = useProfileStore((state) => state.saveHealth);
  const { values, errors, setField, validate } = useFormState(() => toForm(savedHealth));
  const hadHeartAttack = values.conditions.includes('heart_attack');

  const handleContinue = () => {
    const health = validate(healthFormSchema);
    if (!health) return;
    saveHealth({
      ...health,
      // Only keep the date if the condition it describes is still selected.
      heartAttackApproxDate: hadHeartAttack ? health.heartAttackApproxDate : undefined,
    });
    router.push(nextStep(STEP) ?? '/');
  };

  return (
    <StepLayout
      step={STEP}
      title={t('onboarding.health.title')}
      subtitle={t('onboarding.health.subtitle')}
      onPrimary={handleContinue}>
      <ChipGroup
        multiple
        label={t('onboarding.health.conditions')}
        optional
        options={CONDITIONS.map((condition) => ({
          value: condition,
          label: t(`conditions.${condition}`),
        }))}
        value={values.conditions}
        onChange={(conditions) => setField('conditions', conditions)}
      />
      {hadHeartAttack ? (
        <TextField
          label={t('onboarding.health.heartAttackDate')}
          hint={t('onboarding.health.heartAttackDateHint')}
          optional
          value={values.heartAttackApproxDate}
          onChangeText={(text) => setField('heartAttackApproxDate', text)}
          error={errors.heartAttackApproxDate}
          maxLength={40}
        />
      ) : null}
      <TextField
        label={t('onboarding.health.otherConditions')}
        optional
        value={values.otherConditions}
        onChangeText={(text) => setField('otherConditions', text)}
        error={errors.otherConditions}
        maxLength={200}
      />
      <TextField
        label={t('onboarding.health.allergies')}
        hint={t('onboarding.health.allergiesHint')}
        optional
        value={values.allergies}
        onChangeText={(text) => setField('allergies', text)}
        error={errors.allergies}
        maxLength={300}
      />
    </StepLayout>
  );
}

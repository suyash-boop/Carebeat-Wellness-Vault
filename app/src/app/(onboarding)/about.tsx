import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ChipGroup } from '@/components/form/chip-group';
import { TextField } from '@/components/form/text-field';
import { useFormState } from '@/components/form/use-form-state';
import { StepLayout } from '@/features/onboarding/components/step-layout';
import { nextStep } from '@/features/onboarding/steps';
import { useProfileStore } from '@/features/profile/profile-store';
import {
  BLOOD_GROUPS,
  SEXES,
  basicsFormSchema,
  type Basics,
  type BasicsForm,
} from '@/features/profile/schema';

const STEP = '/about';

function toForm(basics: Basics | null): BasicsForm {
  return {
    preferredName: basics?.preferredName ?? '',
    age: basics ? String(basics.age) : '',
    sex: basics?.sex ?? null,
    heightCm: basics ? String(basics.heightCm) : '',
    weightKg: basics?.weightKg !== undefined ? String(basics.weightKg) : '',
    bloodGroup: basics?.bloodGroup ?? null,
  };
}

export default function AboutScreen() {
  const { t } = useTranslation();
  const savedBasics = useProfileStore((state) => state.basics);
  const saveBasics = useProfileStore((state) => state.saveBasics);
  const { values, errors, setField, validate } = useFormState(() => toForm(savedBasics));

  const handleContinue = () => {
    const basics = validate(basicsFormSchema);
    if (!basics) return;
    saveBasics(basics);
    router.push(nextStep(STEP) ?? '/');
  };

  return (
    <StepLayout
      step={STEP}
      title={t('onboarding.about.title')}
      subtitle={t('onboarding.about.subtitle')}
      onPrimary={handleContinue}>
      <TextField
        label={t('onboarding.about.name')}
        value={values.preferredName}
        onChangeText={(text) => setField('preferredName', text)}
        error={errors.preferredName}
        autoComplete="given-name"
        textContentType="givenName"
        autoCapitalize="words"
        maxLength={40}
      />
      <TextField
        label={t('onboarding.about.age')}
        value={values.age}
        onChangeText={(text) => setField('age', text)}
        error={errors.age}
        keyboardType="number-pad"
        maxLength={3}
      />
      <ChipGroup
        label={t('onboarding.about.sex')}
        options={SEXES.map((sex) => ({ value: sex, label: t(`sex.${sex}`) }))}
        value={values.sex}
        onChange={(sex) => setField('sex', sex)}
        error={errors.sex}
      />
      <TextField
        label={t('onboarding.about.height')}
        value={values.heightCm}
        onChangeText={(text) => setField('heightCm', text)}
        error={errors.heightCm}
        keyboardType="number-pad"
        maxLength={3}
      />
      <TextField
        label={t('onboarding.about.weight')}
        optional
        value={values.weightKg}
        onChangeText={(text) => setField('weightKg', text)}
        error={errors.weightKg}
        keyboardType="decimal-pad"
        maxLength={5}
      />
      <ChipGroup
        label={t('onboarding.about.bloodGroup')}
        optional
        options={BLOOD_GROUPS.map((group) => ({ value: group, label: group }))}
        value={values.bloodGroup}
        onChange={(group) => setField('bloodGroup', group)}
        error={errors.bloodGroup}
      />
    </StepLayout>
  );
}

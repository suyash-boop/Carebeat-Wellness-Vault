import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { ChipGroup } from '@/components/form/chip-group';
import { TextField } from '@/components/form/text-field';
import { useFormState } from '@/components/form/use-form-state';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ListRow } from '@/components/ui/list-row';
import { StepLayout } from '@/features/onboarding/components/step-layout';
import { nextStep } from '@/features/onboarding/steps';
import { formatSlotTime, sortSlots } from '@/features/profile/format';
import { useProfileStore } from '@/features/profile/profile-store';
import {
  MEDICINE_SLOTS,
  medicineFormSchema,
  type Medicine,
  type MedicineForm,
} from '@/features/profile/schema';
import { useLanguage } from '@/hooks/use-language';

const STEP = '/medicines';
const EMPTY_FORM: MedicineForm = { displayName: '', doseLabel: '', slots: [] };

export default function MedicinesScreen() {
  const { t } = useTranslation();
  const language = useLanguage();
  const medicines = useProfileStore((state) => state.medicines);
  const addMedicine = useProfileStore((state) => state.addMedicine);
  const removeMedicine = useProfileStore((state) => state.removeMedicine);
  const { values, errors, setField, validate, reset } = useFormState(() => EMPTY_FORM);

  const hasDraft =
    values.displayName.trim() !== '' || values.doseLabel.trim() !== '' || values.slots.length > 0;

  /** Returns false if the form has invalid input that the user must fix. */
  const tryAdd = (): boolean => {
    const medicine = validate(medicineFormSchema);
    if (!medicine) return false;
    addMedicine(medicine);
    reset(EMPTY_FORM);
    return true;
  };

  const handleContinue = () => {
    // Don't silently drop a medicine the user typed but forgot to add.
    if (hasDraft && !tryAdd()) return;
    router.push(nextStep(STEP) ?? '/');
  };

  const describe = (medicine: Medicine) =>
    [
      medicine.doseLabel,
      sortSlots(medicine.slots)
        .map((slot) => `${t(`slots.${slot}`)} ${formatSlotTime(slot, language)}`)
        .join(' · '),
    ]
      .filter(Boolean)
      .join(' — ');

  return (
    <StepLayout
      step={STEP}
      title={t('onboarding.medicines.title')}
      subtitle={t('onboarding.medicines.subtitle')}
      onPrimary={handleContinue}>
      <Card>
        <AppText variant="heading" accessibilityRole="header">
          {t('onboarding.medicines.listTitle')}
        </AppText>
        {medicines.length === 0 ? (
          <AppText color="textMuted">{t('onboarding.medicines.empty')}</AppText>
        ) : (
          medicines.map((medicine) => (
            <ListRow
              key={medicine.id}
              icon="care"
              accent="lime"
              title={medicine.displayName}
              subtitle={describe(medicine)}
              onRemove={() => removeMedicine(medicine.id)}
              removeLabel={t('common.remove')}
            />
          ))
        )}
      </Card>

      <TextField
        label={t('onboarding.medicines.name')}
        value={values.displayName}
        onChangeText={(text) => setField('displayName', text)}
        error={errors.displayName}
        autoCapitalize="words"
        maxLength={60}
      />
      <TextField
        label={t('onboarding.medicines.dose')}
        hint={t('onboarding.medicines.doseHint')}
        optional
        value={values.doseLabel}
        onChangeText={(text) => setField('doseLabel', text)}
        error={errors.doseLabel}
        maxLength={40}
      />
      <ChipGroup
        multiple
        label={t('onboarding.medicines.slots')}
        options={MEDICINE_SLOTS.map(({ id }) => ({
          value: id,
          label: `${t(`slots.${id}`)} · ${formatSlotTime(id, language)}`,
        }))}
        value={values.slots}
        onChange={(slots) => setField('slots', slots)}
        error={errors.slots}
      />
      <Button
        variant="secondary"
        icon="plus"
        label={t('onboarding.medicines.add')}
        onPress={tryAdd}
      />
    </StepLayout>
  );
}

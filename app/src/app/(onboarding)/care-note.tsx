import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

import { TextField } from '@/components/form/text-field';
import { useFormState } from '@/components/form/use-form-state';
import { StepLayout } from '@/features/onboarding/components/step-layout';
import { nextStep } from '@/features/onboarding/steps';
import { useProfileStore } from '@/features/profile/profile-store';
import { careNoteSchema } from '@/features/profile/schema';

const STEP = '/care-note';
const formSchema = z.object({ careNote: careNoteSchema });

export default function CareNoteScreen() {
  const { t } = useTranslation();
  const savedNote = useProfileStore((state) => state.careNote);
  const saveCareNote = useProfileStore((state) => state.saveCareNote);
  const { values, errors, setField, validate } = useFormState(() => ({
    careNote: savedNote ?? '',
  }));

  const handleContinue = () => {
    const result = validate(formSchema);
    if (!result) return;
    saveCareNote(result.careNote);
    router.push(nextStep(STEP) ?? '/');
  };

  return (
    <StepLayout
      step={STEP}
      title={t('onboarding.careNote.title')}
      subtitle={t('onboarding.careNote.subtitle')}
      onPrimary={handleContinue}>
      <TextField
        label={t('onboarding.careNote.label')}
        optional
        multiline
        placeholder={t('onboarding.careNote.placeholder')}
        value={values.careNote}
        onChangeText={(text) => setField('careNote', text)}
        error={errors.careNote}
        maxLength={600}
      />
    </StepLayout>
  );
}

import { useTranslation } from 'react-i18next';

import { Checkbox } from '@/components/form/checkbox';
import { TextField } from '@/components/form/text-field';
import { useFormState } from '@/components/form/use-form-state';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ListRow } from '@/components/ui/list-row';
import { StepLayout } from '@/features/onboarding/components/step-layout';
import { useProfileStore } from '@/features/profile/profile-store';
import { contactFormSchema, type ContactForm } from '@/features/profile/schema';
import { formatIndianMobile } from '@/lib/phone';
import { useSettingsStore } from '@/stores/settings-store';

const STEP = '/contacts';
const EMPTY_FORM: ContactForm = { name: '', relationship: '', phone: '', consent: false };

export default function ContactsScreen() {
  const { t } = useTranslation();
  const contacts = useProfileStore((state) => state.contacts);
  const addContact = useProfileStore((state) => state.addContact);
  const removeContact = useProfileStore((state) => state.removeContact);
  // Completing flips the root guard, which swaps onboarding for the main tabs.
  const completeOnboarding = useSettingsStore((state) => state.completeOnboarding);
  const { values, errors, setField, validate, reset } = useFormState(() => EMPTY_FORM);

  const hasDraft =
    values.name.trim() !== '' ||
    values.relationship.trim() !== '' ||
    values.phone.trim() !== '' ||
    values.consent;

  /** Returns false if the form has invalid input that the user must fix. */
  const tryAdd = (): boolean => {
    const contact = validate(contactFormSchema);
    if (!contact) return false;
    addContact(contact);
    reset(EMPTY_FORM);
    return true;
  };

  const handleFinish = () => {
    if (hasDraft && !tryAdd()) return;
    completeOnboarding();
  };

  return (
    <StepLayout
      step={STEP}
      title={t('onboarding.contacts.title')}
      subtitle={t('onboarding.contacts.subtitle')}
      primaryLabel={t('onboarding.contacts.finish')}
      onPrimary={handleFinish}>
      <Card>
        <AppText variant="heading" accessibilityRole="header">
          {t('onboarding.contacts.listTitle')}
        </AppText>
        {contacts.length === 0 ? (
          <AppText color="textMuted">{t('onboarding.contacts.empty')}</AppText>
        ) : (
          contacts.map((contact) => (
            <ListRow
              key={contact.id}
              icon="family"
              accent="sky"
              title={contact.name}
              subtitle={`${contact.relationship} · ${formatIndianMobile(contact.phone)}`}
              onRemove={() => removeContact(contact.id)}
              removeLabel={t('common.remove')}
            />
          ))
        )}
      </Card>

      <TextField
        label={t('onboarding.contacts.name')}
        value={values.name}
        onChangeText={(text) => setField('name', text)}
        error={errors.name}
        autoCapitalize="words"
        maxLength={40}
      />
      <TextField
        label={t('onboarding.contacts.relationship')}
        hint={t('onboarding.contacts.relationshipHint')}
        value={values.relationship}
        onChangeText={(text) => setField('relationship', text)}
        error={errors.relationship}
        autoCapitalize="sentences"
        maxLength={30}
      />
      <TextField
        label={t('onboarding.contacts.phone')}
        value={values.phone}
        onChangeText={(text) => setField('phone', text)}
        error={errors.phone}
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={16}
      />
      <Checkbox
        label={t('onboarding.contacts.consent')}
        checked={values.consent}
        onChange={(checked) => setField('consent', checked)}
        error={errors.consent}
      />
      <Button
        variant="secondary"
        icon="plus"
        label={t('onboarding.contacts.add')}
        onPress={tryAdd}
      />
    </StepLayout>
  );
}

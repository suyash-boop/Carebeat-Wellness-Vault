import { useTranslation } from 'react-i18next';

import { AppText } from '@/components/ui/app-text';
import { ListRow } from '@/components/ui/list-row';
import { formatSlotTime } from '@/features/profile/format';
import { MEDICINE_SLOTS, type Medicine } from '@/features/profile/schema';
import { useLanguage } from '@/hooks/use-language';

/** Medicines grouped into the day's time slots, in chronological order. */
export function MedicineSchedule({ medicines }: { medicines: Medicine[] }) {
  const { t } = useTranslation();
  const language = useLanguage();

  const entries = MEDICINE_SLOTS.flatMap(({ id: slot }) =>
    medicines
      .filter((medicine) => medicine.slots.includes(slot))
      .map((medicine) => ({ slot, medicine })),
  );

  return entries.map(({ slot, medicine }) => (
    <ListRow
      key={`${slot}-${medicine.id}`}
      icon="clock"
      accent="lime"
      title={medicine.displayName}
      subtitle={[t(`slots.${slot}`), medicine.doseLabel].filter(Boolean).join(' · ')}
      trailing={<AppText variant="bodyStrong">{formatSlotTime(slot, language)}</AppText>}
    />
  ));
}

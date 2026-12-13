import type { AddressInput } from '../api/types';
import { useSettings } from '../lib/queries';
import { Field, Input, Select } from './ui';
import { t } from '../i18n';

export const emptyAddress: AddressInput = { label: '', governorate: '', area: '', block: '', street: '', avenue: '', house: '', floor: '', flat: '', notes: '' };

/** Kuwait address: governorate, area, block, street, avenue, house, floor, flat. */
export function AddressFields({ value, onChange, errors = {}, prefix = '' }: { value: AddressInput; onChange: (a: AddressInput) => void; errors?: Record<string, string>; prefix?: string }) {
  const settings = useSettings();
  const govs = settings.data?.governorates ?? [];
  const areas = govs.find((g) => g.name === value.governorate)?.areas ?? [];
  const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  const err = (k: string) => errors[`${prefix}${k}`];
  return (
    <div className="stack">
      <div className="grid-2">
        <Field label={t('المحافظة')} error={err('governorate')} htmlFor="a-gov">
          <Select id="a-gov" required value={value.governorate} onChange={set('governorate')}>
            <option value="">{t('اختر المحافظة')}</option>
            {govs.map((g) => <option key={g.name} value={g.name}>{g.name}</option>)}
          </Select>
        </Field>
        <Field label={t('المنطقة')} error={err('area')} htmlFor="a-area">
          {areas.length > 0 ? (
            <Select id="a-area" required value={value.area} onChange={set('area')}>
              <option value="">{t('اختر المنطقة')}</option>
              {areas.map((a) => <option key={a}>{a}</option>)}
            </Select>
          ) : <Input id="a-area" required value={value.area} onChange={set('area')} invalid={!!err('area')} />}
        </Field>
      </div>
      <div className="grid-3">
        <Field label={t('القطعة')} error={err('block')} htmlFor="a-block"><Input id="a-block" required inputMode="numeric" value={value.block} onChange={set('block')} invalid={!!err('block')} /></Field>
        <Field label={t('الشارع')} error={err('street')} htmlFor="a-street"><Input id="a-street" required value={value.street} onChange={set('street')} invalid={!!err('street')} /></Field>
        <Field label={t('الجادة (اختياري)')} htmlFor="a-avenue"><Input id="a-avenue" value={value.avenue ?? ''} onChange={set('avenue')} /></Field>
      </div>
      <div className="grid-3">
        <Field label={t('المنزل / المبنى')} error={err('house')} htmlFor="a-house"><Input id="a-house" required value={value.house} onChange={set('house')} invalid={!!err('house')} /></Field>
        <Field label={t('الدور (اختياري)')} htmlFor="a-floor"><Input id="a-floor" value={value.floor ?? ''} onChange={set('floor')} /></Field>
        <Field label={t('الشقة (اختياري)')} htmlFor="a-flat"><Input id="a-flat" value={value.flat ?? ''} onChange={set('flat')} /></Field>
      </div>
      <Field label={t('ملاحظات للمندوب (اختياري)')} htmlFor="a-notes"><Input id="a-notes" value={value.notes ?? ''} onChange={set('notes')} maxLength={255} /></Field>
    </div>
  );
}

/** Drops empty optional fields before sending to the API. */
export function cleanAddress(a: AddressInput): AddressInput {
  const out = { ...a };
  for (const k of ['label', 'avenue', 'floor', 'flat', 'notes'] as const) if (!out[k]) out[k] = null;
  return out;
}

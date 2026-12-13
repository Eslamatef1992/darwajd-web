import type { AddressInput } from '../api/types';
import { useSettings } from '../lib/queries';
import { Field, Input } from './ui';
import { isEn, t } from '../i18n';
import { Dropdown } from './Dropdown';
import { kuwaitGovernorates } from '../lib/kuwait';

export const emptyAddress: AddressInput = { label: '', governorate: '', area: '', block: '', street: '', avenue: '', house: '', floor: '', flat: '', notes: '' };

/** Kuwait address: governorate, area, block, street, avenue, house, floor, flat. */
export function AddressFields({ value, onChange, errors = {}, prefix = '' }: { value: AddressInput; onChange: (a: AddressInput) => void; errors?: Record<string, string>; prefix?: string }) {
  const settings = useSettings();
  // Governorates from store settings (admin can edit), in the order set there; built-in Kuwait list otherwise.
  const configured = settings.data?.governorates ?? [];
  const govs = (configured.length ? configured.map((g) => g.name) : kuwaitGovernorates.map((g) => g.ar)).map((name) => {
    const known = kuwaitGovernorates.find((k) => k.ar === name);
    const custom = configured.find((g) => g.name === name)?.areas ?? [];
    // Every area of the governorate, plus any extra area typed in admin settings.
    const areas: [string, string][] = [...(known?.areas ?? []), ...custom.filter((a) => !known?.areas.some(([ar]) => ar === a)).map((a): [string, string] => [a, a])];
    return { name, label: isEn ? known?.en ?? name : name, areas: [...areas].sort((x, y) => (isEn ? x[1].localeCompare(y[1]) : x[0].localeCompare(y[0], 'ar'))) };
  });
  const gov = govs.find((g) => g.name === value.governorate);
  const areas = gov?.areas ?? [];
  // A saved address whose area is not on the list still shows it.
  const keepArea = value.area && !areas.some(([a]) => a === value.area);
  const set = (k: keyof AddressInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => onChange({ ...value, [k]: e.target.value });
  const setGov = (v: string) => onChange({ ...value, governorate: v, area: v === value.governorate ? value.area : '' });
  const err = (k: string) => errors[`${prefix}${k}`];
  return (
    <div className="stack">
      <div className="grid-2">
        <Field label={t('المحافظة')} error={err('governorate')} htmlFor="a-gov">
          <Dropdown id="a-gov" required invalid={!!err('governorate')} value={value.governorate} onChange={setGov} placeholder={t('اختر المحافظة')} ariaLabel={t('المحافظة')}
            options={govs.map((g) => ({ value: g.name, label: g.label }))} />
        </Field>
        <Field label={t('المنطقة')} error={err('area')} htmlFor="a-area">
          {areas.length > 0 || !value.governorate ? (
            <Dropdown id="a-area" required invalid={!!err('area')} value={value.area} onChange={(v) => onChange({ ...value, area: v })} disabled={!value.governorate}
              placeholder={value.governorate ? t('اختر المنطقة') : t('اختر المحافظة أولاً')} ariaLabel={t('المنطقة')}
              options={[...(keepArea ? [{ value: value.area, label: value.area }] : []), ...areas.map(([ar, en]) => ({ value: ar, label: isEn ? en : ar }))]} />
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

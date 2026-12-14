import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icons';

export interface DropdownOption {
  value: string;
  label: string;
  /** Small text at the end of the row (e.g. a dial code). */
  hint?: string;
  icon?: ReactNode;
}

interface Props {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Class of the trigger button: "select" looks like a form field, "scope" / "select-pill" / "dial" for the others. */
  className?: string;
  /** Custom trigger content; default is the selected label and a chevron. */
  trigger?: (current: DropdownOption | undefined) => ReactNode;
  /** Which edge the menu lines up with. */
  align?: 'start' | 'end';
  menuTitle?: string;
}

/**
 * Site-styled replacement for <select>: white rounded menu, cream row for the selected option, check mark.
 * Keyboard: Enter / Space / arrows open; arrows, Home, End and typing a letter move; Enter picks; Esc closes.
 */
export function Dropdown({ value, options, onChange, ariaLabel, id, placeholder, disabled, required, invalid, className = 'select', trigger, align = 'start', menuTitle }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const uid = useId();
  const listId = `${uid}-list`;
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | TouchEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); };
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const show = () => {
    if (disabled) return;
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const pick = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    setOpen(false);
    btn.current?.focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); show(); }
      return;
    }
    if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Escape') e.preventDefault(); setOpen(false); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); return; }
    if (e.key === 'Home') { e.preventDefault(); setActive(0); return; }
    if (e.key === 'End') { e.preventDefault(); setActive(last); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active); return; }
    if (e.key.length === 1) {
      const now = Date.now();
      typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : '') + e.key.toLowerCase(), at: now };
      const i = options.findIndex((o) => o.label.toLowerCase().replace(/^(ال)/, '').startsWith(typed.current.text) || o.label.toLowerCase().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div className={`dd2 ${open ? 'open' : ''}`} ref={wrap}>
      <button
        ref={btn}
        id={id}
        type="button"
        className={`dd2-trigger ${className} ${invalid ? 'invalid' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${uid}-o${active}` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        {trigger ? trigger(current) : (
          <>
            <span className={`dd2-value ${current ? '' : 'placeholder'}`}>{current?.label ?? placeholder}</span>
            <Icon name="chevronDown" size={16} className="dd2-chev" />
          </>
        )}
      </button>
      {required && (
        // Keeps the browser's "please fill in this field" check working for forms.
        <input className="dd2-native" tabIndex={-1} aria-hidden="true" required value={value} onChange={() => {}} onFocus={() => btn.current?.focus()} />
      )}
      {open && (
        <div className={`pop-menu dd2-menu ${align === 'end' ? 'end' : ''}`}>
          {menuTitle && <div className="pop-title">{menuTitle}</div>}
          <ul role="listbox" id={listId} ref={list} aria-label={ariaLabel}>
            {options.map((o, i) => (
              <li
                key={o.value}
                id={`${uid}-o${i}`}
                data-i={i}
                role="option"
                aria-selected={o.value === value}
                className={`${o.value === value ? 'on' : ''} ${i === active ? 'active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(i)}
              >
                {o.icon}
                <span className="lbl">{o.label}</span>
                {o.hint && <span className="hint num" dir="ltr">{o.hint}</span>}
                {o.value === value && <Icon name="check" size={16} className="tick" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

import './dropdown.css';
import { Icon, type IconName } from './icons';

export interface DropdownOption<T extends string> {
  value: T;
  name: string;
  lang?: string;
}

interface DropdownProps<T extends string> {
  icon: IconName;
  label: string;
  value: T;
  options: readonly DropdownOption<T>[];
  describedBy?: string;
  onPick: (value: T) => void;
}

export function Dropdown<T extends string>({ icon, label, value, options, describedBy, onPick }: DropdownProps<T>) {
  return (
    <span className="dropdown">
      <Icon name={icon} size={18} />
      <select
        aria-label={label}
        aria-describedby={describedBy}
        value={value}
        onChange={({ target }) => {
          const picked = options.find((option) => option.value === target.value);
          if (picked) onPick(picked.value);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} lang={option.lang}>
            {option.name}
          </option>
        ))}
      </select>
      <Icon name="chevronDown" size={12} />
    </span>
  );
}

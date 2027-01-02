import './career-pin.css';
import type { CSSProperties } from 'react';
import type { PinId } from '../core/career-awards';
import { wording } from '../i18n/wording';
import { useCareerStore } from '../stores/career-store';
import { Icon, type IconName } from './icons';

const t = wording().career.honors;
const { world } = wording().wardrobe.room;
const campaign = wording().midnight;
const enamel: Record<PinId, { icon: IconName; color: string; name: string; goal: string }> = {
  key: { icon: 'torch', color: '#854e15', name: campaign.pin1, goal: campaign.pin1Goal },
  dial: { icon: 'moon', color: '#294c6b', name: campaign.pin2, goal: campaign.pin2Goal },
  classic: { icon: 'streetLamp', color: '#126658', name: world('classic'), goal: t.first },
  'harry-potter': { icon: 'sparkle', color: '#5535a8', name: world('harry-potter'), goal: t.first },
  barbie: { icon: 'heel', color: '#bb206e', name: world('barbie'), goal: t.first },
  'hunger-games': { icon: 'flameCards', color: '#ba4611', name: world('hunger-games'), goal: t.first },
  toronto: { icon: 'leaf', color: '#b32336', name: world('toronto'), goal: t.first },
  versatile: { icon: 'shades', color: '#394b70', name: t.versatile, goal: t.versatileGoal },
  streak: { icon: 'flag', color: '#106784', name: t.chain, goal: t.chainGoal },
  hard: { icon: 'eye', color: '#672342', name: t.hard, goal: t.hardGoal },
  inspector: { icon: 'handcuffs', color: '#174cac', name: t.inspector, goal: t.inspectorGoal },
  all: { icon: 'globe', color: '#946011', name: t.all, goal: t.allGoal },
};

export function CareerPin({ id, size = 44 }: { id: PinId; size?: number }) {
  const { icon, color } = enamel[id];
  return (
    <span aria-hidden="true" className="career-pin" style={{ '--enamel': color, fontSize: size } as CSSProperties}>
      <Icon name={icon} size={Math.round(size * 0.55)} />
    </span>
  );
}

export function WornPin() {
  const pin = useCareerStore((s) => s.pin);
  return pin && <CareerPin id={pin} size={22} />;
}

export function PinButton({ id }: { id: PinId }) {
  const active = useCareerStore((s) => s.pin === id);
  const wear = useCareerStore((s) => s.wear);
  const { name } = enamel[id];
  const label = active ? t.remove : t.wear;
  return (
    <button
      type="button"
      className="pin-button"
      data-active={active}
      aria-label={`${label} · ${name}`}
      onClick={() => wear(active ? null : id)}
    >
      {active && <Icon name="check" size={14} />}
      {label}
    </button>
  );
}

export function pinLabel(id: PinId) {
  return enamel[id];
}

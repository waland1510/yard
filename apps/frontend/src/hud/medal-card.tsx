import './medals.css';
import type { Medal } from '../core/medals';

interface MedalCardProps {
  medal: Medal;
  won: boolean;
  isNew?: boolean;
}

export function MedalCard({ medal, won, isNew = false }: MedalCardProps) {
  return (
    <li className="medal" data-won={won}>
      <span className="medal-face" aria-hidden="true">
        {medal.icon}
      </span>
      <span className="medal-text">
        <strong>
          {medal.name}
          {isNew && <em className="medal-new">New</em>}
        </strong>
        <span>{medal.how}</span>
      </span>
    </li>
  );
}

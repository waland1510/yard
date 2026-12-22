import { useState } from 'react';
import { Icon } from '../hud/icons';
import { isNewcomer } from './first-case-record';

export function FirstCaseLink({ onOpen }: { onOpen: () => void }) {
  const [fresh] = useState(isNewcomer);
  return (
    <button type="button" className="title-firstCase" data-fresh={fresh} onClick={onOpen}>
      {fresh && <Icon name="torch" size={26} />}
      <span>
        {fresh ? 'Never played? Take your first case' : 'Replay the training case'}
        {fresh && <small>Two minutes, one arrest</small>}
      </span>
    </button>
  );
}

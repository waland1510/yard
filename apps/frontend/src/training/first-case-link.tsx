import { useState } from 'react';
import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';
import { isNewcomer } from './first-case-record';

const { newcomer, again } = wording().training.invitation;

export function FirstCaseLink({ onOpen }: { onOpen: () => void }) {
  const [fresh] = useState(isNewcomer);
  return (
    <button type="button" className="title-firstCase" data-fresh={fresh} onClick={onOpen}>
      {fresh && <Icon name="torch" size={26} />}
      <span>
        {fresh ? newcomer.name : again}
        {fresh && <small>{newcomer.about}</small>}
      </span>
    </button>
  );
}

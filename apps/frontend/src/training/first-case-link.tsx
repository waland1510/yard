import { Icon } from '../hud/icons';
import { wording } from '../i18n/wording';

const { name, about } = wording().training.invitation;

/** On the title page for newcomers. Everybody else finds the training under "How to play". */
export function FirstCaseLink({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="title-firstCase" onClick={onOpen}>
      <Icon name="torch" size={26} />
      <span>
        {name}
        <small>{about}</small>
      </span>
    </button>
  );
}

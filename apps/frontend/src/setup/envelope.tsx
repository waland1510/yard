import './envelope.css';
import { WaxSeal } from '../hud/wax-seal';

export type EnvelopeState = 'sealed' | 'breaking' | 'opened' | 'stamped';

const CRUMBS = ['a', 'b', 'c', 'd', 'e', 'f'];

/** The back of an envelope, sized by its own font size. */
export function Envelope({ week, state }: { week: number; state: EnvelopeState }) {
  return (
    <span className="envelope" data-state={state} aria-hidden="true">
      <span className="envelope-inside" />
      <span className="envelope-letter">
        <span />
        <span />
        <span />
      </span>
      <span className="envelope-pocket" />
      <span className="envelope-flap" />
      {state === 'breaking' ? (
        <span className="envelope-seal">
          <WaxSeal week={week} className="envelope-half envelope-half--left" />
          <WaxSeal week={week} className="envelope-half envelope-half--right" />
          {CRUMBS.map((crumb) => (
            <span key={crumb} className={`envelope-crumb envelope-crumb--${crumb}`} />
          ))}
        </span>
      ) : (
        state !== 'opened' && (
          <span className="envelope-seal">
            <WaxSeal week={week} />
          </span>
        )
      )}
    </span>
  );
}

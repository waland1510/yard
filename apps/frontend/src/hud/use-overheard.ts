import { useCallStore } from '../stores/call-store';
import { useRunnerStore } from '../stores/runner-store';

/**
 * True while a microphone could pick up this device's speakers and carry them to other players.
 * A paired phone lies beside the desktop, so a call on either of them counts for both.
 */
export function useOverheard(): boolean {
  const paired = useRunnerStore((s) => s.pairingRole !== null);
  return useCallStore((s) => s.joined || s.joining || (paired && s.othersInCall > 0));
}

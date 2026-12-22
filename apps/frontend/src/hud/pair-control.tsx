import './pair-control.css';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { notifications } from '../core/notification-service';
import { getCompanionSession } from '../net/companion-session';
import { useRunnerStore } from '../stores/runner-store';

const COPIED_MS = 1500;

function pairingLink(code: string): string {
  const url = new URL(window.location.href);
  url.searchParams.set('pair', code);
  return url.toString();
}

/** Only a desktop offers to pair a phone, and only while it has none. */
export const useCanPair = (): boolean =>
  useRunnerStore((s) => s.deviceType === 'desktop' && s.pairingRole !== 'controller' && !s.peerConnected);

function useQrCode(code: string | null): string | null {
  const [image, setImage] = useState<string | null>(null);
  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    void (async () => {
      const url = await QRCode.toDataURL(pairingLink(code), {
        width: 180,
        margin: 1,
        color: { dark: '#0b0d12', light: '#ffffff' },
      }).catch(() => null);
      if (!cancelled) setImage(url);
    })();
    return () => {
      cancelled = true;
      setImage(null);
    };
  }, [code]);
  return image;
}

/** Asks the server for a single-use code and shows it until a phone answers. Closing it gives the code up. */
export function PairPhone({ onPaired }: { onPaired: () => void }) {
  const peerConnected = useRunnerStore((s) => s.peerConnected);
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const qrCode = useQrCode(code);

  useEffect(() => {
    if (peerConnected) onPaired();
  }, [peerConnected, onPaired]);

  useEffect(() => {
    const session = getCompanionSession();
    if (!session) {
      notifications.push('warning', 'Connect to a live game first. Pairing needs the server.');
      return;
    }
    let left = false;
    void (async () => {
      const issued = await session.issuePairingCode();
      if (!left) setCode(issued.code);
    })();
    return () => {
      left = true;
      const runner = useRunnerStore.getState();
      if (runner.peerConnected) return;
      session.reset();
      runner.setPairingRole(null);
    };
  }, []);

  const copyLink = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(pairingLink(code));
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      setCopied(false);
    }
  };

  if (!code) return <p role="status">Asking for a code…</p>;
  return (
    <div className="pair-phone">
      <div className="pair-phone-qr">
        {qrCode && <img src={qrCode} alt="Pairing QR code" width={180} height={180} />}
      </div>
      <p>Point your phone’s camera at this code, or open the link on it.</p>
      <p className="pair-phone-code">{code}</p>
      <div className="pair-phone-link">
        <input
          readOnly
          aria-label="Pairing link"
          value={pairingLink(code)}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" onClick={copyLink}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p role="status">Waiting for your phone…</p>
    </div>
  );
}

/** Once a phone has paired, moves are made on it, so whether it is still there stays in sight. */
export function PairStatus() {
  const pairingRole = useRunnerStore((s) => s.pairingRole);
  const peerConnected = useRunnerStore((s) => s.peerConnected);
  const [everPaired, setEverPaired] = useState(false);
  useEffect(() => {
    if (peerConnected) setEverPaired(true);
  }, [peerConnected]);

  if (pairingRole === 'controller' || !(everPaired || peerConnected)) return null;

  const unpair = () => {
    if (!getCompanionSession()?.unpair()) {
      notifications.push('warning', 'Reconnect the desktop before unpairing.');
      return;
    }
    const runner = useRunnerStore.getState();
    runner.setPairingRole(null);
    runner.setPeerConnected(false);
    runner.setPeerPendingMove(null);
    setEverPaired(false);
  };
  return (
    <div className="pair-status" data-connected={peerConnected}>
      {peerConnected ? 'Phone paired' : 'Phone disconnected'}
      <button type="button" onClick={unpair} title="End the companion session">
        Unpair
      </button>
    </div>
  );
}

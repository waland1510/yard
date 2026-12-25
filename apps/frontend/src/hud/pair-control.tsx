import './pair-control.css';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import { notifications } from '../core/notification-service';
import { wording } from '../i18n/wording';
import { getCompanionSession } from '../net/companion-session';
import { useRunnerStore } from '../stores/runner-store';

const t = wording().settings.pairing;

const COPIED_MS = 1500;
const ASK_AGAIN_MS = 5000;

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
      notifications.push('warning', t.needsServer);
      return;
    }
    let left = false;
    const ask = async () => {
      const issued = await session.issuePairingCode();
      window.clearInterval(asking);
      if (!left) setCode(issued.code);
    };
    // Back from a lost connection, a page gets no answer until the server has given up the old one.
    const asking = window.setInterval(ask, ASK_AGAIN_MS);
    void ask();
    return () => {
      left = true;
      window.clearInterval(asking);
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

  if (!code) return <p role="status">{t.asking}</p>;
  return (
    <div className="pair-phone">
      <div className="pair-phone-qr">{qrCode && <img src={qrCode} alt={t.picture} width={180} height={180} />}</div>
      <p>{t.about}</p>
      <p className="pair-phone-code">{code}</p>
      <div className="pair-phone-link">
        <input
          readOnly
          aria-label={t.link}
          value={pairingLink(code)}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" onClick={copyLink}>
          {copied ? t.copied : t.copy}
        </button>
      </div>
      <p role="status">{t.waiting}</p>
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
      notifications.push('warning', t.offline);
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
      {peerConnected ? t.paired : t.lost}
      <button type="button" onClick={unpair} title={t.unpairHint}>
        {t.unpair}
      </button>
    </div>
  );
}

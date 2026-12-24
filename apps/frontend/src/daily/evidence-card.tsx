import { type ReactNode, useEffect, useState } from 'react';
import type { EvidenceCopy } from '../core/daily-share';
import { wording } from '../i18n/wording';
import { paintEvidence } from './evidence-picture';

const { picture: words } = wording().casePage;

interface EvidenceCardProps {
  copy: EvidenceCopy;
  fileName: string;
  /** Goes along with the picture, since a picture cannot be tapped. */
  text: string;
  onNews: (news: string) => void;
  children: ReactNode;
}

const pictureOf = (fileName: string, blob?: Blob) => new File(blob ? [blob] : [], fileName, { type: 'image/png' });

function canSharePictures(fileName: string): boolean {
  return window.matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [pictureOf(fileName)] });
}

export function EvidenceCard({ copy, fileName, text, onNews, children }: EvidenceCardProps) {
  // Safari only opens the share menu straight from a tap, so the picture is ready before it.
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null);
  const [shares] = useState(() => canSharePictures(fileName));

  useEffect(() => {
    const canvas = document.createElement('canvas');
    let current = true;
    let url = '';
    paintEvidence(canvas, copy);
    canvas.toBlob((blob) => {
      if (!blob || !current) return;
      url = URL.createObjectURL(blob);
      setPicture({ blob, url });
    }, 'image/png');
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [copy]);

  const hand = async () => {
    if (!picture) return;
    if (shares) {
      try {
        await navigator.share({ files: [pictureOf(fileName, picture.blob)], text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    const link = document.createElement('a');
    link.href = picture.url;
    link.download = fileName;
    link.click();
    onNews(words.saved);
  };

  return (
    <div className="evidence">
      <img className="evidence-picture" src={picture?.url} alt={words.alt(copy.caseName, copy.outcome, copy.dare)} />
      <div className="evidence-actions">
        {children}
        <button type="button" className="daily-plain" disabled={!picture} onClick={hand}>
          {shares ? words.share : words.save}
        </button>
      </div>
    </div>
  );
}

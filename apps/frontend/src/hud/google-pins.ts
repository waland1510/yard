import type { Player, SquadPin } from '@yard/shared-utils';
import { type RefObject, useEffect } from 'react';
import { castName } from '../core/front-page-copy';
import { pinLine } from '../core/move-feed';
import { getTheme } from '../core/theme-registry';
import { ALL_NODE_IDS, coordsForNode } from '../game/london-coords';
import { useGameStateStore } from '../stores/game-state-store';
import { useSquadPinStore } from '../stores/squad-pin-store';
import { pinStop } from './squad-pins';

const PIN_WIDTH = 34;
const PIN_HEIGHT = 48;
const TARGET_PX = 30;
const ABOVE_EVERY_STOP = 500;

const escapeMarkup = (text: string) => text.replace(/[<>&"']/g, (char) => `&#${char.charCodeAt(0)};`);

function svgIcon(svg: string, width: number, height: number, anchor: google.maps.Point): google.maps.Icon {
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${svg}</svg>`
    )}`,
    scaledSize: new google.maps.Size(width, height),
    anchor,
  };
}

/** The squad's pins on the Google map, and a target on every stop while you choose one. */
export function useGooglePins(
  mapRef: RefObject<google.maps.Map | null>,
  mapReady: boolean,
  pins: readonly SquadPin[] | null,
  players: readonly Player[],
  colors: Record<string, string>
) {
  const themeId = useGameStateStore((s) => s.theme);
  const placing = useSquadPinStore((s) => s.placing);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !pins) return;
    const theme = getTheme(themeId);
    const markers = pins.map((pin, i) => {
      const beside = pins.slice(0, i).filter(({ node }) => node === pin.node).length;
      const initial = escapeMarkup(castName(pin.role, players, theme).match(/\P{C}/u)?.[0] ?? '');
      const mid = PIN_WIDTH / 2;
      return new google.maps.Marker({
        position: coordsForNode(pin.node),
        map,
        icon: svgIcon(
          `<path d="M${mid} ${PIN_HEIGHT - 1} L4 24 A15 15 0 1 1 ${PIN_WIDTH - 4} 24 Z" fill="${colors[pin.role]}" stroke="#fff" stroke-width="2"/>` +
            `<text x="${mid}" y="22" text-anchor="middle" font-family="-apple-system, Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#fff" stroke="#111" stroke-width="2.5" paint-order="stroke">${initial}</text>`,
          PIN_WIDTH,
          PIN_HEIGHT,
          new google.maps.Point(mid + beside * 22, PIN_HEIGHT)
        ),
        zIndex: 270,
        clickable: false,
        title: pinLine(pin, players, theme),
      });
    });
    return () => {
      for (const marker of markers) marker.setMap(null);
    };
  }, [mapRef, mapReady, pins, players, colors, themeId]);

  const choosing = placing && pins !== null;
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !choosing) return;
    const mid = TARGET_PX / 2;
    const icon = svgIcon(
      `<circle cx="${mid}" cy="${mid}" r="${mid - 3}" fill="#e8b64c" fill-opacity="0.15" stroke="#e8b64c" stroke-width="3"/>`,
      TARGET_PX,
      TARGET_PX,
      new google.maps.Point(mid, mid)
    );
    const targets = ALL_NODE_IDS.map((node) => {
      const marker = new google.maps.Marker({
        position: coordsForNode(node),
        map,
        icon,
        zIndex: ABOVE_EVERY_STOP,
        cursor: 'crosshair',
      });
      return { marker, listener: marker.addListener('click', () => pinStop(node)) };
    });
    return () => {
      for (const { marker, listener } of targets) {
        listener.remove();
        marker.setMap(null);
      }
    };
  }, [mapRef, mapReady, choosing]);
}

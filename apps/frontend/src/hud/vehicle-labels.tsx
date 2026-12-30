// In-world destination signage above each vehicle. Projects each vehicle's world position
// to screen coords every frame; renders a small pill near (but slightly above) the vehicle.
// The one being looked at grows to show what the ride costs, and the rest step back.

import './no-entry.css';
import './vehicle-labels.css';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { nodeDisplayName } from '../core/map-data';
import type { BlockedStops, MoveTicketInventory } from '../core/move-validator';
import { rideOf } from '../core/ride';
import { getTheme } from '../core/theme-registry';
import { wording } from '../i18n/wording';
import { useGameStateStore } from '../stores/game-state-store';
import { useManhuntStore } from '../stores/manhunt-store';
import { isShutIn } from '../three/room-footing';
import { isInside } from '../three/vehicle-kit';
import type { VehicleHandle, VehicleKind } from '../three/vehicles';
import type { World } from '../three/world';
import { Icon, ticketIcon } from './icons';
import { type LabelBox, layOutLabels } from './label-layout';
import { TRANSPORT_CHIP } from './tokens';
import { useGuardNames } from './use-typed-names';
import { useNarrowViewport } from './use-viewport';

interface VehicleLabelsProps {
  world: World | null;
  /** Bumps every time the intersection is rebuilt — triggers a fresh DOM render. */
  sceneVersion: number;
  /** Live list of vehicles currently in the scene. */
  getVehicles: () => readonly VehicleHandle[];
  /** Whether to hide labels entirely (during ride / map open). */
  hidden: boolean;
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
  secretArmed: boolean;
  /** Mr. X has a row of special moves above his tickets, which labels must stay clear of. */
  specials: boolean;
  prompt: 'keys' | 'tap' | null;
  /** The one marked in the list of moves: neither a click nor E boards it without aiming at it. */
  getMarked?: () => VehicleHandle | null;
  /** Click handler — fires when the user clicks a label pill (a fat target for the
   *  aerial view where the 3D vehicle is small in screen space). */
  onVehicleClick?: (v: VehicleHandle) => void;
}

interface Label extends LabelBox {
  vehicle: VehicleHandle;
  hangs: number;
  away: number;
  el: HTMLButtonElement;
  shown: boolean;
}

const { rides } = wording().table;
const [useKey] = wording().settings.help.keys.use;

const KINDS: readonly VehicleKind[] = ['taxi', 'bus', 'underground', 'river'];

const HANGS = 3.2;
const OVER_THE_ROOF = 0.35;
const RING = 44;
const AIMED_ASIDE = 0.6;
const NEAREST = 5;
const GROWS_MS = 240;
const WITHIN_HEIGHT = { keys: 0.78, tap: 0.36 } as const;
const READ_MS = 5000;
/** Pills come and go above, such as a paired phone's, so the space is looked at again now and then. */
const REMEASURE_MS = 1000;
const SIDE_ROOM = 12;
const TOP_GAP = 8;
const STRIP_ROOM = 80;
const STRIP_ROOM_NARROW = 108;
const SPECIALS_GAP = 5;
const IN_THE_WAY =
  '.street-minimap, .mini-report, .thumb-stick, .thumb-buttons, .hud-destinations[data-surface="fpv"][data-open="true"]';

const boxOf = ({ left, right, bottom, width, height }: DOMRect): LabelBox => ({
  x: (left + right) / 2,
  y: bottom,
  width,
  height,
});

function hangingHeight({ group, hitMesh }: VehicleHandle, foot: THREE.Vector3): number {
  hitMesh.updateWorldMatrix(true, false);
  const roof = new THREE.Box3().setFromObject(hitMesh).max.y;
  return Math.max(HANGS, roof - group.getWorldPosition(foot).y + OVER_THE_ROOF);
}

const span = (className: string, text?: string) => {
  const el = document.createElement('span');
  el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};

export function VehicleLabels({
  world,
  sceneVersion,
  getVehicles,
  hidden,
  tickets,
  blocked,
  secretArmed,
  specials,
  prompt,
  getMarked,
  onVehicleClick,
}: VehicleLabelsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const themeId = useGameStateStore((s) => s.theme);
  const names = useGuardNames(blocked);
  const narrow = useNarrowViewport();
  const isWarned = useManhuntStore((s) => s.closeCall !== null);
  const gone = hidden || isWarned;

  useEffect(() => {
    const container = containerRef.current;
    if (!world || !container) return;
    const theme = getTheme(themeId);
    const [top, base] = [new THREE.Vector3(), new THREE.Vector3()];

    const labels: Label[] = getVehicles().map((vehicle) => {
      const ride = rideOf(vehicle, { tickets, blocked, names, secretArmed }, theme);
      const refused = ride.guard !== null || ride.left <= 0;
      const clickable = !!onVehicleClick && !refused;
      const name = nodeDisplayName(vehicle.targetNodeId, themeId);

      // Keyboard users reach the same moves through <DestinationList/>; these float with
      // the camera and can sit off-screen, so they stay out of the tab order.
      const el = document.createElement('button');
      el.type = 'button';
      el.tabIndex = -1;
      el.disabled = !clickable;
      el.className = 'vehicle-label';
      el.dataset.empty = String(refused);
      el.style.setProperty('--tone', TRANSPORT_CHIP[vehicle.kind].color);
      el.setAttribute('aria-label', rides.sign(ride));

      if (clickable) {
        el.addEventListener('click', () => {
          vehicle.setHover(false);
          onVehicleClick(vehicle);
        });
        el.addEventListener('mouseenter', () => vehicle.setHover(true));
        el.addEventListener('mouseleave', () => vehicle.setHover(false));
      }

      const title = span('vehicle-label-name');
      const icon = iconsRef.current?.children[KINDS.indexOf(vehicle.kind)]?.cloneNode(true);
      if (icon) title.append(icon);
      if (ride.guard) title.append(span('no-entry'));
      title.append(span('', name), span('vehicle-label-stop', wording().places.number(vehicle.targetNodeId)));

      const price = span('vehicle-label-cost');
      const line = span('');
      line.append(
        ...(refused
          ? [span('', rides.refusal(ride))]
          : [span('', rides.cost(ride)), span('vehicle-label-left', rides.leftAfter(ride))])
      );
      price.append(line);
      el.append(title, price);
      if (clickable) {
        const start = span('vehicle-label-start');
        start.append(
          span('vehicle-label-key', useKey),
          span('vehicle-label-click', rides.setOff.click),
          span('vehicle-label-tap', rides.setOff.tap)
        );
        el.append(start);
      }
      el.append(span('vehicle-label-out', rides.walkOut));
      container.appendChild(el);
      const hangs = hangingHeight(vehicle, base);
      const { offsetWidth: width, offsetHeight: height } = el;
      return { vehicle, hangs, away: 0, el, shown: false, x: 0, y: 0, width, height };
    });

    let focused: VehicleHandle | null = null;
    let marked: VehicleHandle | null = null;
    let around: Label | undefined;
    let readAt = Number.POSITIVE_INFINITY;
    let measureAt = 1;
    let grownAt = 0;
    let topRoom = 0;
    let bottomRoom = 0;
    let width = 0;
    let height = 0;
    let taken: LabelBox[] = [];

    const stop = world.addTick(() => {
      if (gone) return;
      const { innerWidth, innerHeight } = window;
      const now = performance.now();
      const inFocus = labels.find(({ vehicle }) => vehicle.hovered)?.vehicle ?? null;
      if (inFocus !== focused) {
        focused = inFocus;
        container.dataset.focused = String(focused !== null);
        for (const label of labels) {
          label.first = label.vehicle === focused;
          label.el.dataset.focus = String(label.first);
        }
        measureAt = grownAt = now + GROWS_MS;
      }
      const inList = getMarked?.() ?? null;
      if (inList !== marked) {
        marked = inList;
        for (const label of labels) label.el.dataset.marked = String(label.vehicle === marked);
        measureAt = 0;
      }
      if (now > measureAt || now < grownAt || width !== innerWidth || height !== innerHeight) {
        width = innerWidth;
        height = innerHeight;
        measureAt = Math.max(grownAt, now >= grownAt ? now + REMEASURE_MS : 0);
        for (const label of labels) {
          label.width = label.el.offsetWidth;
          label.height = label.el.offsetHeight;
        }
        topRoom = (document.querySelector('.hud-top')?.getBoundingClientRect().bottom ?? 0) + TOP_GAP;
        bottomRoom = innerHeight - (narrow ? STRIP_ROOM_NARROW : STRIP_ROOM);
        // A ticket row can wrap, and a fixed allowance can leave too little room even for one label.
        const ticketsTop = specials && document.querySelector('.hud-specials')?.getBoundingClientRect().top;
        if (ticketsTop) bottomRoom = Math.min(bottomRoom, ticketsTop - SPECIALS_GAP);
        taken = [...document.querySelectorAll(IN_THE_WAY)].map((el) => boxOf(el.getBoundingClientRect()));
      }

      const eyes = world.camera.position;
      const within =
        labels.find(({ vehicle }) => isShutIn(vehicle, eyes)) ??
        labels.find(({ vehicle }) => vehicle.hovered && isInside(vehicle, eyes));
      if (within !== around) {
        for (const label of [around, within]) {
          if (!label) continue;
          label.el.dataset.within = String(label === within);
          label.el.dataset.read = 'false';
        }
        around = within;
        readAt = now + READ_MS;
      }
      const isRead = now > readAt;
      if (within && isRead && within.el.dataset.read !== 'true') {
        within.el.dataset.read = 'true';
        measureAt = grownAt = now + GROWS_MS;
      }
      const visible = labels.filter((label) => {
        if (within) {
          within.x = innerWidth / 2;
          const isTouch = container.dataset.prompt === 'tap';
          within.y = innerHeight * (isTouch ? WITHIN_HEIGHT.tap : isRead ? 1 : WITHIN_HEIGHT.keys);
          return label === within;
        }
        label.away = label.vehicle.group.getWorldPosition(base).distanceTo(eyes);
        top
          .copy(base)
          .setY(base.y + label.hangs)
          .project(world.camera);
        // Beside a tall bus its label would leave the top of the screen; it waits at the edge instead.
        const inView = Math.abs(top.z) <= 1 && Math.abs(top.x) <= 1 && top.y >= -1;
        const show = inView && (top.y <= 1 || base.project(world.camera).y <= 1);
        if (show) {
          label.x = (top.x * 0.5 + 0.5) * innerWidth;
          label.y = (-top.y * 0.5 + 0.5) * innerHeight;
        } else if (label.first) {
          const aside = top.z > 1 ? 0 : THREE.MathUtils.clamp(top.x, -AIMED_ASIDE, AIMED_ASIDE);
          label.x = (aside * 0.5 + 0.5) * innerWidth;
          label.y = innerHeight / 2 - RING;
        }
        return show || label.first;
      });
      for (const [i, label] of visible.sort((a, b) => a.away - b.away).entries()) label.spare = i >= NEAREST;
      const ring = { x: innerWidth / 2, y: (innerHeight + RING) / 2, width: RING, height: RING };
      const placed = layOutLabels(
        visible,
        {
          left: SIDE_ROOM,
          right: innerWidth - SIDE_ROOM,
          top: topRoom,
          bottom: bottomRoom,
        },
        container.dataset.prompt === 'keys' ? [ring, ...taken] : taken
      );
      for (const label of labels) {
        const show = placed.has(label);
        if (show) label.el.style.transform = `translate(${label.x}px, ${label.y}px) translate(-50%, -100%)`;
        if (show !== label.shown) {
          label.shown = show;
          label.el.dataset.shown = String(show);
        }
      }
    });

    return () => {
      stop();
      for (const { el } of labels) el.remove();
    };
  }, [
    world,
    sceneVersion,
    getVehicles,
    gone,
    tickets,
    blocked,
    names,
    secretArmed,
    specials,
    onVehicleClick,
    themeId,
    narrow,
    getMarked,
  ]);

  return (
    <>
      <div ref={iconsRef} hidden>
        {KINDS.map((kind) => (
          <Icon key={kind} name={ticketIcon(kind, themeId)} size={20} />
        ))}
      </div>
      <div ref={containerRef} className="vehicle-labels" data-prompt={prompt ?? undefined} />
    </>
  );
}

// In-world destination signage above each vehicle. Projects each vehicle's world position
// to screen coords every frame; renders a small pill near (but slightly above) the vehicle.
// The one being looked at grows to show what the ride costs, and the rest step back.

import './no-entry.css';
import './vehicle-labels.css';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { nodeDisplayName } from '../core/map-data';
import { type BlockedStops, type MoveTicketInventory, moveTicketKind } from '../core/move-validator';
import { characterFor, getTheme } from '../core/theme-registry';
import { useGameStateStore } from '../stores/game-state-store';
import type { VehicleHandle, VehicleKind } from '../three/vehicles';
import type { World } from '../three/world';
import { Icon, ticketIcon } from './icons';
import { type LabelBox, layOutLabels } from './label-layout';
import { TRANSPORT_CHIP } from './tokens';
import { useNarrowViewport } from './use-viewport';

interface VehicleLabelsProps {
  world: World | null;
  /** Bumps every time the intersection is rebuilt — triggers a fresh DOM render. */
  sceneVersion: number;
  /** Live list of vehicles currently in the scene. */
  getVehicles: () => VehicleHandle[];
  /** Whether to hide labels entirely (during ride / map open). */
  hidden: boolean;
  tickets: MoveTicketInventory;
  blocked: BlockedStops;
  secretArmed: boolean;
  /** Mr. X has a row of special moves above his tickets, which labels must stay clear of. */
  specials: boolean;
  /** Click handler — fires when the user clicks a label pill (a fat target for the
   *  aerial view where the 3D vehicle is small in screen space). */
  onVehicleClick?: (v: VehicleHandle) => void;
}

interface Label extends LabelBox {
  vehicle: VehicleHandle;
  el: HTMLButtonElement;
  shown: boolean;
}

const KINDS: readonly VehicleKind[] = ['taxi', 'bus', 'underground', 'river'];

const LABEL_VERTICAL_OFFSET = 3.2; // world units above the vehicle origin
/** Pills come and go above, such as a paired phone's, so the space is looked at again now and then. */
const REMEASURE_MS = 1000;
const SIDE_ROOM = 12;
const TOP_GAP = 8;
const STRIP_ROOM = 80;
const STRIP_ROOM_NARROW = 108;
const SPECIALS_ROOM = 56;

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
  onVehicleClick,
}: VehicleLabelsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const themeId = useGameStateStore((s) => s.theme);
  const narrow = useNarrowViewport();

  useEffect(() => {
    const container = containerRef.current;
    if (!world || !container) return;
    const theme = getTheme(themeId);

    const labels: Label[] = getVehicles().map((vehicle) => {
      const ticketKind = moveTicketKind(vehicle.kind, secretArmed);
      const remaining = tickets[ticketKind];
      const ticketName = theme.transportation[ticketKind];
      const empty = remaining <= 0;
      const guard = blocked.get(vehicle.targetNodeId);
      const refusal = guard
        ? `${characterFor(theme, guard).name} is standing there`
        : empty && `No ${ticketName} ticket`;
      const clickable = !!onVehicleClick && !refusal;
      const name = nodeDisplayName(vehicle.targetNodeId, themeId);

      // Keyboard users reach the same moves through <DestinationList/>; these float with
      // the camera and can sit off-screen, so they stay out of the tab order.
      const el = document.createElement('button');
      el.type = 'button';
      el.tabIndex = -1;
      el.disabled = !clickable;
      el.className = 'vehicle-label';
      el.dataset.empty = String(!!refusal);
      el.style.setProperty('--tone', TRANSPORT_CHIP[vehicle.kind].color);
      const cost = refusal || `1 ${ticketName} ticket, ${remaining - 1} left after`;
      el.setAttribute(
        'aria-label',
        `${theme.transportation[vehicle.kind]} to ${name}, stop ${vehicle.targetNodeId}. ${cost}`
      );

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
      if (guard) title.append(span('no-entry'));
      title.append(span('', name), span('vehicle-label-stop', `#${vehicle.targetNodeId}`));

      const price = span('vehicle-label-cost');
      const line = span('');
      line.append(
        ...(refusal
          ? [span('', refusal)]
          : [span('', `1 ${ticketName} ticket`), span('vehicle-label-left', `${remaining - 1} left after`)])
      );
      price.append(line);
      el.append(title, price);
      container.appendChild(el);
      return { vehicle, el, shown: false, x: 0, y: 0, width: el.offsetWidth, height: el.offsetHeight };
    });

    const top = new THREE.Vector3();
    const base = new THREE.Vector3();
    let focused: VehicleHandle | null = null;
    let measureAt = 1;
    let topRoom = 0;

    const stop = world.addTick(() => {
      if (hidden) return;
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
        measureAt = now + 240;
      }
      if (now > measureAt) {
        measureAt = now + REMEASURE_MS;
        for (const label of labels) {
          label.width = label.el.offsetWidth;
          label.height = label.el.offsetHeight;
        }
        topRoom = (document.querySelector('.hud-top')?.getBoundingClientRect().bottom ?? 0) + TOP_GAP;
      }

      const visible = labels.filter((label) => {
        label.vehicle.group.getWorldPosition(base);
        top
          .copy(base)
          .setY(base.y + LABEL_VERTICAL_OFFSET)
          .project(world.camera);
        // Beside a tall bus its label would leave the top of the screen; it waits at the edge instead.
        const inView = Math.abs(top.z) <= 1 && Math.abs(top.x) <= 1 && top.y >= -1;
        const show = inView && (top.y <= 1 || base.project(world.camera).y <= 1);
        if (show) {
          label.x = (top.x * 0.5 + 0.5) * innerWidth;
          label.y = (-top.y * 0.5 + 0.5) * innerHeight;
        }
        return show;
      });
      const placed = layOutLabels(visible, {
        left: SIDE_ROOM,
        right: innerWidth - SIDE_ROOM,
        top: topRoom,
        bottom: innerHeight - (narrow ? STRIP_ROOM_NARROW : STRIP_ROOM) - (specials ? SPECIALS_ROOM : 0),
      });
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
    hidden,
    tickets,
    blocked,
    secretArmed,
    specials,
    onVehicleClick,
    themeId,
    narrow,
  ]);

  return (
    <>
      <div ref={iconsRef} hidden>
        {KINDS.map((kind) => (
          <Icon key={kind} name={ticketIcon(kind, themeId)} size={20} />
        ))}
      </div>
      <div ref={containerRef} className="vehicle-labels" />
    </>
  );
}

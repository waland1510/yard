import { useEffect, useRef, useState } from 'react';
import { needsStillImages } from '../core/device-surface';
import { allNodes, getNode } from '../core/map-data';
import { PLAYER_COLOR } from '../hud/tokens';
import type { broadcastCamera } from '../three/broadcast-camera';
import type { Shot } from './coverage';

type Camera = ReturnType<typeof broadcastCamera>;
interface Props {
  theme: string;
  shot: Shot;
  overhead: boolean;
  reduced: boolean;
}

export function City({ theme, shot, overhead, reduced }: Props) {
  const [flat, setFlat] = useState(needsStillImages);
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera | null>(null);
  const latest = useRef({ shot, overhead, reduced });
  useEffect(() => {
    latest.current = { shot, overhead, reduced };
    camera.current?.show(shot, overhead, reduced);
  }, [shot, overhead, reduced]);
  useEffect(() => {
    const screen = canvas.current;
    if (flat || !screen) return;
    let active = true;
    const fallback = () => {
      if (active) setFlat(true);
    };
    async function start(surface: HTMLCanvasElement) {
      const { broadcastCamera, prepareCity } = await import('../three/broadcast-camera');
      const look = await prepareCity(theme);
      if (!active) return;
      camera.current = broadcastCamera(surface, look, PLAYER_COLOR);
      const frame = latest.current;
      camera.current.show(frame.shot, frame.overhead, frame.reduced);
    }
    screen.addEventListener('webglcontextlost', fallback);
    void start(screen).catch(fallback);
    return () => {
      active = false;
      screen.removeEventListener('webglcontextlost', fallback);
      camera.current?.dispose();
      camera.current = null;
    };
  }, [theme, flat]);
  if (!flat) return <canvas ref={canvas} />;
  const focus = !overhead && shot.focus && getNode(shot.focus.node);
  return (
    <svg aria-hidden="true" viewBox={focus ? `${focus.x - 290} ${focus.y - 225} 580 520` : '0 -80 1200 1170'}>
      {allNodes().map((node) => (
        <g key={node.id}>
          {node.taxi?.map((id) => {
            const end = getNode(id);
            return (
              end && <line key={id} x1={node.x} y1={node.y} x2={end.x} y2={end.y} stroke="#35546c" strokeWidth={2} />
            );
          })}
          <circle cx={node.x} cy={node.y} r={4} fill="#85a5be" />
        </g>
      ))}
      {shot.pins.map(({ role, node }) => {
        const at = getNode(node);
        return (
          at && (
            <circle
              key={role}
              cx={at.x}
              cy={at.y}
              r={role === shot.focus?.role ? 18 : 11}
              fill={PLAYER_COLOR[role]}
              stroke="white"
              strokeWidth={3}
            />
          )
        );
      })}
    </svg>
  );
}

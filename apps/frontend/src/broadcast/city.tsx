import { useEffect, useRef, useState } from 'react';
import { needsStillImages } from '../core/device-surface';
import { allNodes, getNode } from '../core/map-data';
import { characterFor, getTheme } from '../core/theme-registry';
import { PLAYER_COLOR } from '../hud/tokens';
import { wording } from '../i18n/wording';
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
  const markers = useRef(new Map<string, HTMLElement>());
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
      camera.current = broadcastCamera(surface, look, PLAYER_COLOR, (key, x, y) => {
        const marker = markers.current.get(key);
        if (!marker) return;
        marker.style.transform = `translate3d(${Math.round(x * window.innerWidth)}px,${Math.round(y * window.innerHeight)}px,0)`;
      });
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
  const cast = getTheme(theme);
  const { focus, trail } = shot;
  const start = focus?.from != null && focus.from !== focus.node ? getNode(focus.from) : null;
  const bind = (key: string) => (element: HTMLElement | null) => {
    if (element) markers.current.set(key, element);
    else markers.current.delete(key);
  };
  if (!flat)
    return (
      <>
        <canvas ref={canvas} />
        <div className="tv-markers" aria-hidden="true">
          {start && <i key="origin" ref={bind('origin')} className="tv-origin" />}
          {trail && (
            <span key="trail" ref={bind('trail')} className="tv-trail">
              <b>{wording().table.dock.trailRound(trail.round)}</b>
            </span>
          )}
          {shot.pins.map(({ role }) => {
            const actor = characterFor(cast, role);
            return (
              <span key={role} ref={bind(role)} className="tv-agent" data-active={role === focus?.role}>
                <img src={actor.image} alt="" width={30} height={30} style={{ borderColor: PLAYER_COLOR[role] }} />
                {role === focus?.role && <b>{actor.name}</b>}
              </span>
            );
          })}
        </div>
      </>
    );

  const end = focus && getNode(focus.node);
  const clue = trail && getNode(trail.node);
  return (
    <svg aria-hidden="true" viewBox="0 -40 1200 1170">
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
      {start && end && (
        <>
          <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke="#ffdc87" strokeWidth={6} />
          <circle cx={start.x} cy={start.y} r={10} fill="#ffdc87" />
        </>
      )}
      {clue && (
        <circle cx={clue.x} cy={clue.y} r={34} stroke="#ff7181" strokeDasharray="8 4" strokeWidth={5} fill="none" />
      )}
      {shot.pins.map(({ role, node }) => {
        const at = getNode(node);
        const size = role === focus?.role ? 64 : 44;
        return (
          at && (
            <g key={role} transform={`translate(${at.x} ${at.y})`}>
              <circle r={size / 2 + 4} fill={PLAYER_COLOR[role]} />
              <image
                href={characterFor(cast, role).image}
                x={-size / 2}
                y={-size / 2}
                width={size}
                height={size}
                clipPath="circle(50%)"
              />
            </g>
          )
        );
      })}
    </svg>
  );
}

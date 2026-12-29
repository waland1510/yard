import { vi } from 'vitest';

/** jsdom has no Web Audio. This stands in for it and keeps a record of what was scheduled. */
class FakeParam {
  value = 0;
  setValueAtTime = vi.fn();
  linearRampToValueAtTime = vi.fn();
  exponentialRampToValueAtTime = vi.fn();
  setTargetAtTime = vi.fn();
  cancelScheduledValues = vi.fn();
}

/** Vitest keeps every mock for the whole file, so a parameter gets its own only once somebody asks for it. */
export class FakeNode {
  private readonly params = new Map<string, FakeParam>();
  private param(name: string) {
    const param = this.params.get(name) ?? new FakeParam();
    this.params.set(name, param);
    return param;
  }
  get gain() {
    return this.param('gain');
  }
  get frequency() {
    return this.param('frequency');
  }
  get detune() {
    return this.param('detune');
  }
  get pan() {
    return this.param('pan');
  }
  get Q() {
    return this.param('Q');
  }
  connect = vi.fn((target: unknown) => target);
  disconnect = vi.fn();
  start = vi.fn((_at?: number) => undefined);
  stop = vi.fn((_at?: number) => undefined);
}

export class FakeAudio {
  static all: FakeAudio[] = [];
  static get last() {
    return FakeAudio.all[FakeAudio.all.length - 1];
  }
  currentTime = 0;
  sampleRate = 8;
  state = 'running';
  destination = new FakeNode();
  sources: FakeNode[] = [];
  private source = () => {
    const node = new FakeNode();
    this.sources.push(node);
    return node;
  };
  createBuffer = () => ({ getChannelData: () => new Float32Array(8) });
  createGain = () => new FakeNode();
  createBiquadFilter = () => new FakeNode();
  createStereoPanner = () => new FakeNode();
  limiter = new FakeNode();
  createDynamicsCompressor = () => this.limiter;
  createOscillator = this.source;
  createBufferSource = this.source;
  resume = vi.fn(async () => undefined);
  close = vi.fn(async () => {
    this.state = 'closed';
  });
  constructor() {
    FakeAudio.all.push(this);
  }
}

export function installFakeAudio(): void {
  FakeAudio.all = [];
  vi.stubGlobal('AudioContext', FakeAudio);
}

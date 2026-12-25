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

export class FakeNode {
  gain = new FakeParam();
  frequency = new FakeParam();
  pan = new FakeParam();
  Q = new FakeParam();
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

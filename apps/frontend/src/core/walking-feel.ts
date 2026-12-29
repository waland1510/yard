export interface Feel {
  sensitivity: number;
  inverted: boolean;
  view: number;
  bobbing: boolean;
}

export const EASY_FEEL: Feel = { sensitivity: 1, inverted: false, view: 66, bobbing: true };
export const SENSITIVITY = { least: 0.3, most: 3, step: 0.1 };
export const VIEW = { least: 55, most: 90, step: 1 };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export function readFeel(saved: unknown): Feel {
  const found = isRecord(saved) ? saved : {};
  const within = (value: unknown, { least, most }: { least: number; most: number }, usual: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(most, Math.max(least, value)) : usual;
  const either = (value: unknown, usual: boolean) => (typeof value === 'boolean' ? value : usual);
  return {
    sensitivity: within(found.sensitivity, SENSITIVITY, EASY_FEEL.sensitivity),
    inverted: either(found.inverted, EASY_FEEL.inverted),
    view: within(found.view, VIEW, EASY_FEEL.view),
    bobbing: either(found.bobbing, EASY_FEEL.bobbing),
  };
}

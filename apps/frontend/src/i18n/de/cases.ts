/** A noun with its article. Each form is named after what `der` turns into in front of a masculine one. */
export interface Declined {
  der: string;
  den: string;
  dem: string;
}

export type Genus = 'm' | 'f' | 'n';

const ARTICLES: Record<Genus, Declined> = {
  m: { der: 'der', den: 'den', dem: 'dem' },
  f: { der: 'die', den: 'die', dem: 'der' },
  n: { der: 'das', den: 'das', dem: 'dem' },
};

const INDEFINITE: Record<Genus, { ein: string; einen: string; einem: string }> = {
  m: { ein: 'ein', einen: 'einen', einem: 'einem' },
  f: { ein: 'eine', einen: 'eine', einem: 'einer' },
  n: { ein: 'ein', einen: 'ein', einem: 'einem' },
};

export function definite(genus: Genus, name: string): Declined {
  const { der, den, dem } = ARTICLES[genus];
  return { der: `${der} ${name}`, den: `${den} ${name}`, dem: `${dem} ${name}` };
}

export function indefinite(genus: Genus, name: string) {
  const { ein, einen, einem } = INDEFINITE[genus];
  return { ein: `${ein} ${name}`, einen: `${einen} ${name}`, einem: `${einem} ${name}` };
}

/** "Dazzles", but "Bellatrix’" and "Mister X’". */
export const genitive = (name: string) => (/(s|ß|x|z|ce)$/i.test(name) ? `${name}’` : `${name}s`);

/** `{stop.zu}`, `{stop.von}`: every form of a word as a slot of its own. */
export const slots = (word: string, forms: object | undefined): Record<string, string> =>
  Object.fromEntries(Object.entries(forms ?? {}).map(([form, text]) => [`${word}.${form}`, text]));

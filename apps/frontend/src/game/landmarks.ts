// A subset of the 200 London nodes get named landmarks for the FPV labels and paper map.
// Anything not in this table gets an invented street name.
// These are the famous Scotland Yard board landmark assignments (approximate).
import { streetName } from '../core/street-names';

export const LANDMARK_NAMES: Record<number, string> = {
  1: "Regent's Park",
  3: 'Marylebone',
  13: 'Baker Street',
  14: 'Camden Market',
  46: "King's Cross",
  59: 'Notting Hill',
  62: 'Hyde Park',
  67: 'Oxford Circus',
  70: 'Chinatown',
  79: 'Piccadilly Circus',
  87: 'Trafalgar Square',
  88: 'Covent Garden',
  89: 'Leicester Square',
  93: 'Natural History Museum',
  102: 'Buckingham Palace',
  104: 'Somerset House',
  111: 'Mile End',
  115: 'Westminster',
  118: 'Tower Bridge',
  128: 'Tower Hill',
  140: 'St. Paul’s',
  153: 'Bank',
  159: 'Liverpool Street',
  165: 'Waterloo',
  185: 'Bond Street',
  192: 'Battersea',
  199: 'Holborn',
};

export function nodeDisplayName(nodeId: number): string {
  const name = LANDMARK_NAMES[nodeId];
  if (name) return name;
  return streetName(nodeId, 'classic');
}

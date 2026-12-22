const CAUGHT = [
  [
    'Sherlock would be jealous.',
    'One door, one Mr. X. Show-off.',
    'He hadn’t even taken his hat off.',
    'The Chief wants to know how you did that.',
  ],
  [
    'Watson would write this one up.',
    'Wrong door, right detective.',
    'He was halfway out of the window.',
    'Very tidy. The tea is on the Yard.',
  ],
  [
    'Lestrade would call that a triumph.',
    'Cutting it fine, detective.',
    'Third time lucky. We won’t tell the Chief.',
    'The report will say it was all part of the plan.',
  ],
] as const;

const ESCAPED = [
  'He waved at you from the bus.',
  'He sends his regards, and a postcard.',
  'The Chief would like a word. Bring your badge.',
  'You were very thorough. In the wrong places.',
] as const;

/** Takes no clue about the case itself, so that a shared verdict cannot give one away. */
export function verdictLine(caseNumber: number, caught: boolean, raids: number): string {
  const lines = caught ? CAUGHT[Math.min(raids, CAUGHT.length) - 1] : ESCAPED;
  return lines[caseNumber % lines.length];
}

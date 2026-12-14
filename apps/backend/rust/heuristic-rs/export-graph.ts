import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapData } from '@yard/shared-utils';

const TRANSPORTS = ['taxi', 'bus', 'underground'] as const;
const size = Math.max(...mapData.nodes.map(node => node.id)) + 1;
const rows: string[] = Array.from({ length: size }, () => '    [&[], &[], &[]],');

let exported = 0;
for (const node of mapData.nodes) {
  const neighbours = TRANSPORTS.flatMap(type => node[type] ?? []);
  if (node.id < 0) {
    // Negative ids are unconnected waypoints; an empty row behaves the same as a missing one.
    if (neighbours.length > 0) throw new Error(`waypoint ${node.id} has connections the table cannot hold`);
    continue;
  }
  const outside = neighbours.find(id => !Number.isInteger(id) || id < 0 || id >= size);
  if (outside !== undefined) throw new Error(`node ${node.id} links to ${outside}, outside the table`);

  const lists = TRANSPORTS.map(type => `&[${(node[type] ?? []).join(', ')}]`);
  rows[node.id] = `    [${lists.join(', ')}],`;
  exported++;
}

const source = [
  '// Generated from shared-utils mapData by export-graph.ts. Do not edit: regenerate with',
  '// `bun run apps/backend/rust/heuristic-rs/export-graph.ts`.',
  '',
  `pub const NODE_TABLE_SIZE: usize = ${size};`,
  '',
  '/// Neighbours per node id, as `[taxi, bus, underground]`. Ids absent from the map are empty.',
  'pub static GRAPH: [[&[u16]; 3]; NODE_TABLE_SIZE] = [',
  ...rows,
  '];',
  '',
].join('\n');

const directory = join(import.meta.dir, 'src', 'port');
mkdirSync(directory, { recursive: true });
writeFileSync(join(directory, 'graph.rs'), source);
process.stdout.write(`wrote ${exported} nodes (table size ${size})\n`);

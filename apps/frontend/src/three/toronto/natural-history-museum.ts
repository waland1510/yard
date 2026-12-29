import type { Restyle } from '../world-set';
import { banner, crystalSkin } from './natural-history-museum-art';
import { coneosaurus, crystal, rubble } from './natural-history-museum-crystal';
import { postedSign } from './pieces';
import { rocco } from './rocco';
import { lamplit, notice, roadworks } from './signs';

export const naturalHistoryMuseum: Restyle = {
  without: ['gallery-banner', 'whale-label'],
  atlas: [1024, 512],
  *add({ kit, atlas, rng }) {
    const silk = atlas.cell('banner', 200, 460, banner);
    yield;
    const skin = atlas.cell('crystal', 256, 256, crystalSkin);
    const beast = atlas.cell('beast', 230, 130, lamplit(roadworks('CONEOSAURUS', 'BLOCKS ONE LANE'), 0.4));
    const label = atlas.cell(
      'label',
      280,
      90,
      lamplit(notice({ lines: ['LAST IN LINE', 'STILL WAITING'], field: '#0b2740', ink: '#ffdf9e' }), 0.6)
    );

    for (const side of [-1, 1])
      for (const z of [-10, -25.73]) {
        kit.pane(silk, side * 9.6, 2.33, z + 0.12, 2.52, 5.78);
        kit.rod('solid', 0xc9933f, [side * 8.2, 8.18, z], [side * 11, 8.18, z], 0.05);
      }
    kit.pane(label, 0, 0.42, -9.32, 2.35, 0.75);
    rocco(kit, [0.72, 1.12, -9.72], { size: 1, yaw: -0.6 });

    crystal(kit, skin);
    rubble(kit, rng);
    coneosaurus(kit, [6.6, 0.09, -13], 1, 0.3);
    postedSign(kit, beast, [2.9, 0.09, -11.4], [2.1, 1.18], 1.25, -0.1);
  },
};

import { glide, type Kit, type Piece, thunk } from './journey-kit';

function rustle({ hiss }: Kit, at: number, peak: number) {
  for (let flick = 0; flick < 4; flick++) {
    hiss(at + flick * 0.022 + Math.random() * 0.012, {
      peak: peak * (0.5 + Math.random() * 0.5),
      decay: 0.02 + Math.random() * 0.03,
      cutoff: 2400 + Math.random() * 4200,
    });
  }
}

export const foldedMap: Piece = (kit, at) => {
  const { hiss } = kit;
  const quiet = kit.bed(420);
  for (let crease = 0; crease < 8; crease++) rustle(kit, at + 0.55 + crease * 0.035, 0.3);
  for (let flap = 0; flap < 14; flap++) {
    hiss(at + 0.66 + flap * 0.1, { peak: 0.09, attack: 0.05, decay: 0.08, cutoff: 1300 + Math.random() * 900 });
    rustle(kit, at + 0.72 + flap * 0.1, 0.17);
  }
  thunk(kit, at + 2.05, 0.16);
  glide(quiet, at + 2.1, 0.05, 0.6);
  return (there) => {
    for (let flap = 0; flap < 10; flap++) {
      hiss(there + 0.08 + flap * 0.1, { peak: 0.1, attack: 0.04, decay: 0.09, cutoff: 1700 + Math.random() * 900 });
      rustle(kit, there + 0.11 + flap * 0.1, 0.2);
    }
    hiss(there + 1.07, { peak: 0.13, attack: 0.12, decay: 0.35, cutoff: 1900 });
    glide(quiet, there + 0.9, 0.0001, 0.5);
  };
};

export const chimneyPost: Piece = (kit, at) => {
  const { hiss } = kit;
  const roar = kit.bed(330);
  const draught = kit.bed(1150);
  const night = kit.bed(620);
  hiss(at + 0.25, { peak: 0.22, attack: 0.05, decay: 0.3, cutoff: 5200 });
  glide(roar, at + 0.4, 0.75, 0.35);
  glide(draught, at + 0.4, 0.3, 0.3);
  for (let ember = 0; ember < 20; ember++) {
    hiss(at + 0.45 + ember * 0.08 + Math.random() * 0.05, {
      peak: 0.07 + Math.random() * 0.14,
      decay: 0.018,
      cutoff: 1500 + Math.random() * 4500,
    });
  }
  for (let thing = 0; thing < 6; thing++) rustle(kit, at + 0.85 + thing * 0.22, 0.15);
  glide(roar, at + 2.16, 0.05, 0.25);
  glide(draught, at + 2.16, 0.03, 0.3);
  glide(night, at + 2.16, 0.32, 0.4);
  return (there) => {
    glide(night, there, 0.0001, 0.2);
    glide(roar, there, 0.0001, 0.4);
    glide(draught, there, 0.35, 0.1);
    glide(draught, there + 0.3, 0.0001, 0.15);
    thunk(kit, there + 0.35, 0.5);
    hiss(there + 0.4, { peak: 0.14, attack: 0.03, decay: 0.7, cutoff: 900 });
  };
};

export const sevenLeagues: Piece = (kit, at) => {
  const { hiss } = kit;
  const wind = kit.bed(640);
  thunk(kit, at + 0.6, 0.5);
  kit.again(at + 0.6, at + 4.6, (step) => {
    glide(wind, step + 0.05, 0.42, 0.3);
    glide(wind, step + 0.5, 0.1, 0.35);
    glide(wind, step + 0.85, 0.34, 0.25);
    glide(wind, step + 1.17, 0.04, 0.1);
    thunk(kit, step + 1.17, 0.34);
    hiss(step + 1.19, { peak: 0.12, attack: 0.02, decay: 0.3, cutoff: 3200 });
    return 1.35;
  });
  return (there) => {
    thunk(kit, there + 1.1, 0.3);
    glide(wind, there + 1.1, 0.0001, 0.2);
  };
};

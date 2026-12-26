import { uncapital } from '../grammar';
import type { Wording } from '../wording';

const missions: Wording['seasons']['missions'] = {
  winter: {
    classic: {
      name: 'Lichterfahrt',
      task: 'In einem Spiel die Lichter am Trafalgar Square und am Oxford Circus ansehen und gewinnen.',
      praise: 'Viertausend Lämpchen. Ich habe unter dem einen geparkt, das kaputt war.',
    },
    toronto: {
      name: 'Schlittschuhe selbst mitbringen',
      task: 'In einem Spiel am Nathan Phillips Square und am St. Lawrence Market halten und gewinnen.',
      praise: 'Eislaufen und ein warmes Sandwich. Mehr Winter gibt es nicht. Der Rest ist Schneeschippen.',
    },
  },
  spring: {
    classic: {
      name: 'Pollenflug',
      task: 'In einem Spiel im Regent’s Park und in Notting Hill halten und gewinnen.',
      praise: 'Blüten von einem Ende der Stadt bis zum anderen. Ich habe an jeder Haltestelle geniest.',
    },
    toronto: {
      name: 'In voller Blüte',
      task: 'Während des Spiels am High Park halten und gewinnen.',
      praise: 'Du hast die Blüte gesehen? Ich verpasse sie um einen Tag. Jedes Jahr. Seit 1974.',
    },
  },
  summer: {
    classic: {
      name: 'Erdbeeren mit Sahne',
      task: 'In einem Spiel in Covent Garden und im Hyde Park halten und gewinnen.',
      praise: 'Erdbeeren in Covent Garden, ein Liegestuhl im Hyde Park. Ich hatte ein Käsebrötchen im Auto.',
    },
    toronto: {
      name: 'Baustellensaison',
      task: 'Gewinnen, ohne die U-Bahn zu nehmen. Die ist sowieso gesperrt.',
      praise: 'Keine einzige Fahrt mit der U-Bahn. Und du warst schneller da. Sag denen bloß nichts.',
    },
  },
  autumn: {
    classic: {
      name: 'Die Gespenstertour',
      task: 'In einem Spiel am Tower Hill und bei St Paul’s halten und gewinnen.',
      praise: 'Zwei Spukorte vor Mitternacht. Der Stadtführer hat drei Touristen verloren. Das ist normal, sagt er.',
    },
    toronto: {
      name: 'Winterspeck',
      task: 'In einem Spiel am Kensington Market und am St. Lawrence Market halten und gewinnen.',
      praise: 'Beide Märkte vor dem ersten Schnee. Das ist kein Einkauf. Das ist Winterschlaf.',
    },
  },
};

const names: Wording['seasons']['names'] = {
  winter: 'Winter',
  spring: 'Frühling',
  summer: 'Sommer',
  autumn: 'Herbst',
};

const seals: Wording['seasons']['seals'] = {
  winter: 'Die Schneeflocke',
  spring: 'Die Kirschblüte',
  summer: 'Die Sonne',
  autumn: 'Das Ahornblatt',
};

const headings: Wording['seasons']['headings'] = {
  winter: 'Der Winter ist da',
  spring: 'Der Frühling ist da',
  summer: 'Der Sommer ist da',
  autumn: 'Der Herbst ist da',
};

const intros: Wording['seasons']['intros'] = {
  winter: 'Es schneit in London und Toronto.',
  spring: 'London und Toronto stehen in Blüte.',
  summer: 'In London und Toronto ist es warm. Das Eis wartet nicht.',
  autumn: 'In London und Toronto fällt das Laub.',
};

const card: Wording['seasons']['card'] = {
  gives: (outfit) => `Verkleidung: ${outfit}`,
  both: 'Schaffst du beide, gehört dir auch das Siegel der Jahreszeit.',
  done: 'Erledigt',
  play: 'Spielen',
  playLabel: (mission) => `Spielen: ${mission}`,
};

const news: Wording['seasons']['news'] = {
  label: 'Der Auftrag der Jahreszeit',
  earned: (seal) => `Dein neues Siegel: ${uncapital(seal)}. Es liegt in deiner Akte.`,
  half: 'Noch ein Auftrag in der anderen Stadt, und das Siegel der Jahreszeit gehört dir.',
};

const shelf: Wording['seasons']['shelf'] = {
  title: (count) => `Siegel der Jahreszeiten: ${count}`,
  waiting: 'Schaffe beide Aufträge der Jahreszeit, dann gehört es dir.',
};

export const seasons: Wording['seasons'] = { missions, names, seals, headings, intros, card, news, shelf };

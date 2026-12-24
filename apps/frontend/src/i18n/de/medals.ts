import type { Wording } from '../wording';
import { times } from './numbers';

export const medals: Wording['medals'] = {
  'gone-by-morning': {
    name: 'Weg im Morgengrauen',
    how: 'Entkomme dem Team',
    story: 'Die Sonne ging um 6.42 Uhr auf. Sie macht von ihrem Schweigerecht Gebrauch.',
    drawing: 'Die aufgehende Sonne hebt eine Augenbraue, während eine Gestalt mit Koffer über die Dächer schleicht',
  },
  'close-shave': {
    name: 'Haarscharf',
    how: 'Entkomme, nachdem ein Detektiv nur eine Haltestelle hinter dir war',
    story: 'Sie haben dich um ein Haar erwischt. Das Haar hatte weniger Glück.',
    drawing: 'Ein Rasiermesser verfehlt das Gesicht und kappt die Spitze eines prächtigen Schnurrbarts',
  },
  ghost: {
    name: 'Das Gespenst',
    how: 'Entkomme, ohne dass je ein Detektiv nur eine Haltestelle hinter dir war',
    story: 'Zeugen beschreiben einen Hut, einen Mantel und tadellose Manieren.',
    drawing: 'Hut, Brille und Mantel grüßen höflich, und niemand steckt drin',
  },
  'double-trouble': {
    name: 'Das doppelte Lottchen',
    how: 'Nutze beide Doppelzüge in einem Spiel, oder nutze den einzigen in einem kurzen Spiel und entkomme',
    story: 'Einer ging nach links, einer nach rechts. Beide waren du.',
    drawing: 'Zwei gleiche Flüchtige beäugen einander, einer davon hinter einem falschen Schnurrbart',
  },
  'river-rat': {
    name: 'Wasserratte',
    how: 'Verschwinde mit der Fähre',
    story: 'Kein Ticket, keine Welle, kein Nachsendeantrag.',
    drawing: 'Eine Ratte mit Kapitänsmütze segelt im Mondschein davon und schwenkt mit dem Schwanz ein Taschentuch',
  },
  'grand-tour': {
    name: 'Große Rundfahrt',
    how: ({ full, quick }) => `Besuche ${full} Sehenswürdigkeiten in einem Spiel, oder ${quick} in einem kurzen`,
    story: 'Du hast alle Sehenswürdigkeiten gesehen. Dich hat keine gesehen.',
    drawing: 'Auf einem Riesenrad spähen zwei Augen aus einem Koffer voller Aufkleber',
  },
  gotcha: {
    name: 'Hab dich!',
    how: 'Mach die Festnahme selbst',
    story: 'Der Hut leistete keinen Widerstand. Der Rest hat sich den ganzen Weg beschwert.',
    drawing: 'Ein verdutzter Flüchtiger mit Zylinder hebt beide Hände, sie stecken in Handschellen',
  },
  'team-effort': {
    name: 'Teamarbeit',
    how: 'Sei dabei, wenn jemand aus deinem Team die Festnahme macht oder ihr die Zielperson gemeinsam einkesselt',
    story: 'Ein sehr großer Detektiv hat zugegriffen. Den Mantel bitte nicht aufknöpfen.',
    drawing: 'Drei Detektive stehen einander auf den Schultern, alle in einem einzigen langen Mantel',
  },
  'quick-work': {
    name: 'Kurzer Prozess',
    how: ({ full, quick }) =>
      `Fasse die Zielperson in höchstens ${full} Runden, oder in ${quick} bei einem kurzen Spiel`,
    story: 'Akte auf, Akte zu, und der Tee ist immer noch zu heiß.',
    drawing: 'Eine Tasse Tee auf einer Stoppuhr, der Dampf hat die Form eines Blitzes',
  },
  'eleventh-hour': {
    name: 'Kurz vor knapp',
    how: ({ full, quick }) =>
      `Fasse die Zielperson in Runde ${full} oder später, oder ab Runde ${quick} bei einem kurzen Spiel`,
    story: 'Alle anderen lagen schon im Bett. Der Wecker beinahe auch.',
    drawing: 'Ein Wecker mit Schlafmütze gähnt um elf, ein Auge ist noch offen',
  },
  'hot-on-the-trail': {
    name: 'Heiße Spur',
    how: (count) => `Sei in einem Spiel ${times(count)} nur eine Haltestelle hinter der Zielperson`,
    story: 'Die Fußspuren waren noch warm. Die Nase auch.',
    drawing: 'Ein Bluthund mit Sherlock-Mütze, seine Nase glüht feuerrot',
  },
  'picture-postcard': {
    name: 'Postkartenmotiv',
    how: 'Fasse die Zielperson an einer Sehenswürdigkeit',
    story: 'Beste Sicht auf die Festnahme. Die Taube hätte gern Abzüge.',
    drawing: 'Eine Briefmarke mit der Tower Bridge, ruiniert von einer sehr großen Taube',
  },
  'sharp-eye': {
    name: 'Adlerauge',
    how: 'Löse den Fall des Tages mit der ersten Razzia',
    story: 'Ein Blick, eine Razzia, ein sehr verdutzter Flüchtiger.',
    drawing: 'Eine Lupe über einem riesigen Auge, die Iris ist eine Zielscheibe',
  },
  'on-the-case': {
    name: 'Immer im Dienst',
    how: 'Löse den Fall des Tages an drei Tagen hintereinander',
    story: 'Drei Tage am Stück. Der Kalender würde sich jetzt gern setzen.',
    drawing: 'Ein Kalender mit der Zahl Drei rennt in roten Schuhen los',
  },
};

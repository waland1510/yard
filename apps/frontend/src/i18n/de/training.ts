import type { Wording } from '../wording';

export const training: Wording['training'] = {
  title: 'Dein erster Fall',
  home: 'Scotland Yard',
  sound: {
    on: 'Ton an',
    off: 'Ton aus',
  },
  skip: 'Training überspringen',
  skipScene: 'Szene überspringen',
  chief: 'Chefinspektor Mudge',
  you: 'Du',
  stamp: 'Gefasst',
  chase: {
    title: 'Die Verfolgung',
    line: 'Mister X steigt ins schwarze Taxi. Mit einem Taxiticket kommst du einen Halt weit. Los!',
    action: 'Im Taxi hinterher',
  },
  clue: {
    title: 'Die Spur',
    line: 'Er hat in Westminster ein Taxi genommen. Jede rote Laterne zeigt ein mögliches Versteck. Prüfen wir zwei davon.',
    action: 'Team losschicken',
  },
  searching: 'Zwei Kollegen sind unterwegs …',
  oneClear: 'Eine Straße ist frei. Noch zwei Laternen.',
  arrest: {
    title: 'Die Festnahme',
    line: 'Beide Straßen sind frei. Bleibt der Buckingham Palace. Nur eine Taxifahrt von dir entfernt!',
    action: 'Mister X schnappen',
  },
  ending: {
    title: 'Dingfest gemacht!',
    says: 'Direkt vor dem Palast. Die Wachen haben nicht mal geblinzelt.',
    detective: {
      name: 'Richtig spielen',
      about: '12 Runden gegen einen weniger raffinierten Mister X',
      busy: 'Team wird gerufen…',
    },
    fugitive: {
      name: 'Lieber Mister X sein',
      about: 'Fünf Detektive sind hinter dir her',
      busy: 'Verkleidung wird gepackt…',
    },
    refused: 'Der Fall ließ sich nicht öffnen. Versuch es noch mal.',
    again: 'Noch mal spielen',
    toTitle: 'Zur Startseite',
    back: 'Zurück',
    tips: 'Tipps für mein erstes Spiel',
  },
  tips: [
    'Folge einer Linie von deinem Halt. Für jede Fahrt brauchst du ein passendes Ticket.',
    'Wenn Mister X auftaucht, versuche ihm den Weg abzuschneiden.',
    'Unter „Wo ist Mister X?“ auf der Karte siehst du die möglichen Halte.',
  ],
  invitation: {
    newcomer: {
      name: 'Neu hier? Löse deinen ersten Fall',
      about: 'Drei Züge, eine Festnahme',
    },
    again: 'Training wiederholen',
  },
};

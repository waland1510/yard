import type { ThemeName } from '../../core/theme-registry';
import type { Wording } from '../wording';

type Career = Wording['career'];

const ranks: Career['ranks'] = {
  detective: [
    { title: 'Constable', remark: 'Ausrüstung: eine Pfeife, ein Stadtplan.' },
    { title: 'Kriminalanwärter', remark: 'Darf ein Notizbuch führen. Und einen Bleistift.' },
    { title: 'Sergeant', remark: 'Kocht den Tee. Macht die Festnahmen.' },
    { title: 'Inspektor', remark: 'Hat einen langen Mantel und so ein Gefühl.' },
    { title: 'Chefinspektor', remark: 'Arbeitet grundsätzlich allein. Zu fünft.' },
    { title: 'Superintendent', remark: 'Größerer Schreibtisch. Derselbe kalte Tee.' },
    { title: 'Commander', remark: 'Sagt „Brücken sperren!“, und sie werden gesperrt.' },
    { title: 'Vizepräsident', remark: 'Weiß, wo gestern Nacht jedes Taxi war.' },
    { title: 'Polizeipräsident', remark: 'London schläft, weil du es nicht tust.' },
  ],
  fugitive: [
    { title: 'Taschendieb', remark: 'Zuletzt gesehen beim Blick auf deine Uhr.' },
    { title: 'Schwarzfahrer', remark: 'Schuldet der U-Bahn einen Penny.' },
    { title: 'Fassadenkletterer', remark: 'Klingelt nie. Tritt sich aber die Füße ab.' },
    { title: 'Tresorknacker', remark: 'Hört gut zu. Geht früh.' },
    { title: 'Fluchtkünstler', remark: 'Wartet nie aufs Wechselgeld.' },
    { title: 'Meister der Maske', remark: 'Hat womöglich dieses Plakat gedruckt.' },
    { title: 'Kronjuwelier', remark: 'Hat sie nur zum Polieren mitgenommen.' },
    { title: 'Staatsfeind Nr.\u00a01', remark: 'Nicht nähern. Klappt ohnehin nicht.' },
    { title: 'Das Phantom von London', remark: 'Auf jedem Foto verwackelt.' },
  ],
};

const themedTitles: Career['themedTitles'] = {
  'harry-potter': {
    detective: [
      'Vertrauensschüler',
      'Aurorenlehrling',
      'Auror',
      'Oberauror',
      'Schwarzmagierjäger',
      'Chef der Auroren',
      'Chef der Strafverfolgung',
      'Erster Untersekretär',
      'Zaubereiminister',
    ],
    fugitive: [
      'Zauberstabdiebin',
      'Besendiebin',
      'Tränkeschmugglerin',
      'Stammgast der Nokturngasse',
      'Gringotts-Einbrecherin',
      'Heimlicher Animagus',
      'Askaban-Ausbrecherin',
      'Unerwünschte Nr.\u00a01',
      'Phantom der Nokturngasse',
    ],
  },
  barbie: {
    detective: [
      'Strandwache',
      'Spürnäschen',
      'Superspürnase',
      'Stil-Inspektorin',
      'Käpt’n Indiz',
      'Glitzer-Chefin',
      'Glamour-Kommandantin',
      'Traumhaus-Direktorin',
      'Chefin von allem',
    ],
    fugitive: [
      'Partycrasherin',
      'Sonnenbrillendiebin',
      'Glitzerbanditin',
      'Schrankplünderin',
      'Laufstegflüchtige',
      'Königin der Verkleidung',
      'Tiara-Sammlerin',
      'Fabelhaft und flüchtig',
      'Das Pinke Phantom',
    ],
  },
  'hunger-games': {
    detective: [
      'Tribut wider Willen',
      'Neuling im Trainingscenter',
      'Verbündeter',
      'Scharfschütze',
      'Sieger',
      'Mentor',
      'Truppführer',
      'Rebellenkommandant',
      'Der Spotttölpel',
    ],
    fugitive: [
      'Ungeladener Gast im Kapitol',
      'Rationendieb',
      'Sponsorenschwindler',
      'Entlaufener Friedenswächter',
      'Stylist auf Abwegen',
      'Oberster Spielmacher',
      'Zeremonienmeister',
      'Feind der Distrikte',
      'Das Phantom des Kapitols',
    ],
  },
  toronto: {
    detective: [
      'Fahrscheinsammler',
      'Hilfskontrolleur',
      'Verspätungsermittler',
      'Bahnsteigdetektiv',
      'Umsteigeexperte',
      'Nachtbusveteran',
      'Dezernatsleiter Waschbär',
      'Hüter des Fahrplans',
      'Bürgermeister der 501',
    ],
    fugitive: [
      'Deckelheber',
      'Drehkreuzspringer',
      'Biotonnenknacker',
      'Dachbodenmieter',
      'Schuppenbaron',
      'Pate vom Komposthaufen',
      'Terrassenschreck',
      'Stadtplage Nr.\u00a01',
      'Das Phantom der Queen Street',
    ],
  },
};

const figures = new Intl.NumberFormat('de-DE');

const CURRENCIES: Record<ThemeName, string> = {
  classic: 'Pfund',
  'harry-potter': 'Galleonen',
  barbie: 'Pfund',
  'hunger-games': 'Pfund',
  toronto: 'Dollar',
};

export const career: Career = {
  honors: {
    overview: 'Ränge & Rekorde',
    awards: 'Erfolge',
    allWorlds: 'Alle Welten',
    shared: 'Beide Ränge gelten für alle fünf Welten. Die Rekorde unten folgen deiner Auswahl.',
    legacy: 'Ältere Spiele ohne Welt zählen nur unter „Alle Welten“.',
    path: 'Ränge & Belohnungen',
    streak: 'Aktuelle Siegesserie',
    highScore: 'Meiste Punkte in einem Spiel',
    pinHelp: 'Verdiene ein Abzeichen und trage es an deinem Porträt auf diesem Gerät.',
    wear: 'Anstecken',
    remove: 'Ablegen',
    unlocked: 'Abzeichen freigeschaltet',
    record: 'Persönlicher Rekord',
    first: 'Gewinne ein Spiel in dieser Welt.',
    versatile: 'Doppelagent',
    versatileGoal: 'Gewinne auf beiden Seiten.',
    chain: 'Hattrick',
    chainGoal: 'Gewinne dreimal in Folge.',
    hard: 'Gegen alle Chancen',
    hardGoal: 'Gewinne auf der höchsten Stufe.',
    inspector: 'Inspektorenmarke',
    inspectorGoal: 'Sammle 350 Punkte als Ermittler.',
    all: 'Weltenbummler',
    allGoal: 'Gewinne in allen fünf Welten.',
  },

  ranks,
  themedTitles,
  issuers: {
    classic: 'Scotland Yard',
    'harry-potter': 'Zaubereiministerium',
    barbie: 'Traumhaus-Zentrale',
    'hunger-games': 'Kommando Distrikt 13',
    toronto: 'Waschbärenamt',
  },
  reward: (amount, theme) => `${figures.format(amount)} ${CURRENCIES[theme]}`,
  atTheYard: (title) => `Beim Yard: ${title}`,
};

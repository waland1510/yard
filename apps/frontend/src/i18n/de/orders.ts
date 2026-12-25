import { uncapital } from '../grammar';
import type { Wording } from '../wording';

type Orders = Wording['orders'];

/** Mudge says "Sie" to everybody. The tasks are infinitives, so they suit his letter and the game's "du" alike. */
const jobs: Orders['jobs'] = {
  'smile-please': {
    name: 'Bitte recht freundlich',
    task: 'In Westminster gesehen werden und trotzdem entkommen.',
    praise: 'Direkt vor dem Parlament gesichtet. Drinnen hat es natürlich keiner gemerkt.',
  },
  'nothing-to-declare': {
    name: 'Nichts zu verzollen',
    task: 'Ohne ein einziges Geheimticket entkommen.',
    praise: 'Kein einziges Geheimticket? Das hätte ich Ihnen nie zugetraut. Das beunruhigt mich.',
  },
  'now-you-see-me': {
    name: 'Eben war er noch da',
    task: 'Einen Doppelzug in einer Runde mit Sichtung beginnen und entkommen.',
    praise: 'Ich hatte Sie im Visier. Ich habe geblinzelt. Das passiert mir nicht noch mal.',
  },
  'yours-sincerely': {
    name: 'Hochachtungsvoll',
    task: 'Alle drei Grußkarten hinterlassen. Zwei davon müssen gefunden werden.',
    praise: 'Zwei Grußkarten auf meinem Schreibtisch, noch vor dem Mittagessen. Schöne Handschrift. Keine Manieren.',
  },
  'one-at-a-time': {
    name: 'Immer der Reihe nach',
    task: 'Ohne Doppelzug entkommen.',
    praise: 'Ein Schritt nach dem anderen, wie ein Ehrenmann. Ein Ehrenmann, den ich verhaften werde.',
  },
  'scene-of-the-crime': {
    name: 'Zurück am Tatort',
    task: 'An eine Haltestelle zurückkehren, an der man Mister X gesehen hat, und trotzdem entkommen.',
    praise: 'Der Täter kommt immer zurück. Das sage ich seit Jahren. Ich war gerade in der Mittagspause.',
  },
  'sea-legs': {
    name: 'Seefest',
    task: 'In einem Spiel zweimal die Fähre nehmen.',
    praise: 'Zweimal über die Themse. Mir wird schon in der Badewanne schlecht.',
  },
  'who-goes-there': {
    name: 'Wer da?',
    task: 'In einem langen Spiel drei Züge hintereinander Geheimtickets nutzen und entkommen.',
    praise: 'Drei Geheimtickets am Stück. Meine Karte ist jetzt ein einziges großes Fragezeichen.',
  },
  'the-full-set': {
    name: 'Einmal mit allem',
    task: 'In einem Spiel Taxi, Bus, U-Bahn und Fähre nehmen und entkommen.',
    praise: 'Taxi, Bus, U-Bahn und Boot. Das Hochrad haben Sie vergessen.',
  },
  'one-for-the-album': {
    name: 'Fürs Familienalbum',
    task: 'An zwei verschiedenen Sehenswürdigkeiten gesehen werden und trotzdem entkommen.',
    praise: 'Reizende Urlaubsfotos. Schicken Sie ruhig auch die aus dem Gefängnis.',
  },
  'afternoon-tea': {
    name: 'Fünf-Uhr-Tee',
    task: 'In einem Spiel am Buckingham-Palast und in der Baker Street halten und entkommen.',
    praise: 'Tee im Palast, danach ein Keks in der 221B. An mich hat wieder keiner gedacht.',
  },
  'no-buses-tonight': {
    name: 'Hier fährt nichts mehr',
    task: 'Mit einer Festnahme an einer Bushaltestelle gewinnen.',
    praise: 'An der Bushaltestelle geschnappt. Er wartete seit zwanzig Minuten. Der Bus auch.',
  },
  'the-stakeout': {
    name: 'Auf der Lauer',
    task: 'Bei jeder Sichtung an einer U-Bahn-Station stehen und gewinnen.',
    praise: 'Jedes Mal an der Station. Das ist kein Glück. Das ist eine Thermoskanne und ein guter Mantel.',
  },
  'report-to-the-yard': {
    name: 'Zum Rapport',
    task: 'Während der Jagd in Westminster vorbeischauen und gewinnen.',
    praise: 'Nett, dass Sie vorbeigeschaut haben. Meine Kekse sind mit Ihnen gegangen. Darüber reden wir noch.',
  },
  'in-his-footsteps': {
    name: 'In seinen Fußstapfen',
    task: 'An zwei Haltestellen stehen, an denen Mister X schon war, und gewinnen.',
    praise: 'Schritt für Schritt hinterher. Mir tun schon vom Zuhören die Knie weh.',
  },
  'no-third-photograph': {
    name: 'Kein drittes Foto',
    task: 'Gewinnen, bevor Mister X dreimal gesehen wurde.',
    praise: 'Gefasst vor dem dritten Foto. Die Zeitungen schäumen.',
  },
  'fresh-ground': {
    name: 'Neuland',
    task: 'Gewinnen, ohne zweimal an derselben Haltestelle zu halten.',
    praise: 'Nie zweimal dieselbe Haltestelle. Ihr Vorgänger ist eine Woche lang um Holborn gekreist.',
  },
  'exact-change': {
    name: 'Bitte passend zahlen',
    task: 'Gewinnen, und zwar mit einer Busfahrt als allerletzter Fahrt.',
    praise: 'Sie kamen mit der Linie 24 zur Festnahme. So pünktlich war die noch nie.',
  },
  'going-underground': {
    name: 'Ab in den Untergrund',
    task: 'Dreimal U-Bahn fahren und gewinnen.',
    praise: 'Dreimal U-Bahn. Sie riechen nach Bremsstaub und Triumph.',
  },
  'nowhere-to-run': {
    name: 'Kein Ausweg',
    task: 'Gewinnen, während ein zweiter Detektiv nur eine Haltestelle entfernt ist.',
    praise: 'Einer packt zu, einer hält den Mantel. Das nenne ich Teamarbeit.',
  },
  'skates-on': {
    name: 'Aufs Glatteis',
    task: 'Für die Eisbahn am Somerset House halten und gewinnen.',
    praise: 'Dreifache Pirouette, höre ich. Ich war auch mal dort. Man musste einen Kran holen.',
  },
  'fresh-air': {
    name: 'Frische Luft',
    task: 'Gewinnen, ohne U-Bahn zu fahren.',
    praise: 'Kein einziges Mal U-Bahn. Da haben Sie ja den Himmel gesehen. Wie ist er so?',
  },
  'they-come-in-threes': {
    name: 'Drei auf einen Streich',
    task: 'Drei Busse hintereinander nehmen und gewinnen.',
    praise: 'Drei Busse, einer nach dem anderen. Ich warte seit März auf einen.',
  },
  'out-of-this-world': {
    name: 'Nicht von dieser Welt',
    task: 'Ein Spiel in der Harry-Potter- oder der Barbie-Welt gewinnen.',
    praise: 'Das liegt außerhalb meiner Zuständigkeit. Jetzt brauche ich den Passierschein A38.',
  },
  'camera-shy': {
    name: 'Kamerascheu',
    task: 'Gewinnen, ohne an einer einzigen Sehenswürdigkeit zu halten.',
    praise: 'Ganz London, und nicht eine Postkarte. Meine Schwester wird sehr enttäuscht sein.',
  },
  'a-bit-of-everything': {
    name: 'Von allem etwas',
    task: 'In drei Zügen hintereinander Taxi, Bus und U-Bahn nehmen und gewinnen.',
    praise: 'Taxi, Bus, U-Bahn, zack, zack, zack. Ihre Spesenabrechnung ist ein Kunstwerk.',
  },
  'table-for-one': {
    name: 'Tisch für eine Person',
    task: 'Für ein paar Teigtaschen in Chinatown halten und gewinnen.',
    praise:
      'Sie haben mir eine Teigtasche mitgebracht. Ich habe sie als Beweismittel erfasst. Das Beweismittel war köstlich.',
  },
  'missed-the-bus': {
    name: 'Bus verpasst',
    task: 'Gewinnen, ohne einen einzigen Bus zu nehmen.',
    praise: 'Kein einziger Bus. Die Fahrer haben geschrieben. Man vermisst Sie.',
  },
  'the-scenic-route': {
    name: 'Kleiner Umweg',
    task: 'An vier verschiedenen Sehenswürdigkeiten halten und gewinnen.',
    praise: 'Vier Sehenswürdigkeiten und ein Sieg. Ich habe Sie zum Dienst geschickt, nicht in den Urlaub.',
  },
  elementary: {
    name: 'Elementar',
    task: 'In der Baker Street halten und gewinnen.',
    praise: 'Sie haben in der 221B um Hilfe gebeten? Über die 221B wird hier nicht gesprochen.',
  },
};

const openings: Orders['openings'] = [
  'Drei Aufträge für diese Woche. Lesen, erledigen, Brief aufessen. Ich habe ihn extra auf Esspapier drucken lassen.',
  'In meinem Büro tropft es von der Decke, deshalb kommen Ihre Befehle per Post. Drei Stück. Der braune Ring ist Tee.',
  'Mister X führt etwas im Schilde. Sie auch, falls jemand fragt. Und zwar das hier.',
  'Der Polizeipräsident will Ergebnisse. Ich will ein Käsebrot. Kümmern Sie sich um die Ergebnisse.',
  'Kohldampf hat Sie dafür vorgeschlagen. Er hat auf Sie gezeigt und ist weggerannt.',
  'Alle im Yard bekommen dieselben drei Befehle. So weit wie Sie liest sonst keiner.',
  'Ich habe das hier mit Wachs versiegelt, damit nur geschultes Personal hineinkommt. Gut gemacht.',
  'Neue Woche, neue Befehle. Die alten liegen hinter der Heizung, falls es Sie interessiert.',
];

const postscripts: Orders['postscripts'] = [
  'PS: Ja, bei einem davon spielen Sie Mister X. Wer eine Ratte fangen will, muss denken wie eine Ratte. Vorsicht bei Gullys.',
  'PS: Bitte nicht die Taube auf meinem Fensterbrett füttern. Sie ist im Einsatz.',
  'PS: Wenn man Sie erwischt, kennen wir uns nicht. Wenn Sie gewinnen, haben Sie alles von mir gelernt.',
  'PS: Stempel sagt, das verstößt gegen die Vorschriften. Das sagt Stempel auch über Treppen.',
  'PS: Wenn Sie alle drei schaffen, kommt mein Siegel drauf. Es ist ein gutes Siegel. Es war sündhaft teuer.',
];

const signOffs: Orders['signOffs'] = [
  'Alle drei? In einer Woche? Ich habe allen erzählt, es war meine Idee.',
  'Drei von drei. Als ich es hörte, bin ich aufgestanden. Dann habe ich mich wieder gesetzt.',
  'Der ganze Brief, erledigt. Hier ist mein Siegel. Nicht auf die Heizung legen.',
  'Alles vollzählig und in Ordnung. Kann sein, dass mir eine Träne kam. Es war staubig.',
];

const seals: Orders['seals'] = {
  umbrella: 'Der Regenschirm',
  bowler: 'Die Melone',
  teapot: 'Die Teekanne',
  magnifier: 'Die Lupe',
  pigeon: 'Die Taube',
  whistle: 'Die Trillerpfeife',
  key: 'Der Dietrich',
  helmet: 'Der Bobby-Helm',
};

const PLAY_AS: Orders['addressed'] = {
  fugitive: 'Als Mister X spielen',
  detective: 'Als Detektiv spielen',
  either: 'Auf beliebiger Seite spielen',
};

export const orders: Orders = {
  jobs,
  openings,
  postscripts,
  signOffs,
  addressed: {
    fugitive: 'Als Mister X',
    detective: 'Als Detektiv',
    either: 'Auf beliebiger Seite',
  },
  seals,
  dates: (from, to) => {
    const month = (date: Date) => date.toLocaleDateString('de-DE', { month: 'long', timeZone: 'UTC' });
    const start = month(from) === month(to) ? '' : ` ${month(from)}`;
    return `${from.getUTCDate()}.${start} bis ${to.getUTCDate()}. ${month(to)}`;
  },
  share: {
    title: (week, count) => `Versiegelte Befehle, Woche ${week}: alle ${count} erledigt 🏅`,
    dare: 'Kannst du Befehle befolgen?',
  },
  envelope: {
    name: 'Versiegelte Befehle',
    fresh: 'Neu diese Woche',
    progress: (done, of) => `${done} von ${of} erledigt`,
    complete: 'Alles erledigt',
    breakSeal: 'Siegel brechen',
    later: 'Erst mal liegen lassen',
  },
  letter: {
    from: 'Von Chefinspektor Mudge',
    title: 'Ihre Befehle',
    week: (week, during) => `Woche ${week}: ${during}`,
    close: 'Brief weglegen',
    done: 'Erledigt',
    play: 'Spielen',
    playLabel: (side, order) => `${PLAY_AS[side]}: ${order}`,
    earned: (seal) => ({
      before: 'Ihr neues Siegel: ',
      strong: uncapital(seals[seal]),
      after: '. Es liegt in Ihrer Akte.',
    }),
    signature: 'Mudge',
    daysLeft: (days, complete) => {
      if (complete) return days === 1 ? 'Morgen neue Befehle' : `Neue Befehle in ${days} Tagen`;
      return days === 1 ? 'Letzter Tag' : `Noch ${days} Tage`;
    },
  },
  shelf: {
    title: (count) => `Mudges Siegel: ${count}`,
    waiting: 'Erledige die drei versiegelten Befehle dieser Woche, dann gehört es dir.',
    week: (week) => `Woche ${week}`,
  },
};

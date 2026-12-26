import type { Wording } from '../wording';
import { career } from './career';
import { medals } from './medals';
import { themes } from './themes';

const [, assistant, sergeant, inspector] = career.ranks.detective.map(({ title }) => title);
const [, dodger, climber, cracker, artist, , jeweller] = career.ranks.fugitive.map(({ title }) => title);
const medal = (id: keyof typeof medals) => `Hol dir die Medaille „${medals[id].name}“.`;

export const wardrobe: Wording['wardrobe'] = {
  outfits: {
    trench: { name: 'Der Trenchcoat', line: 'Kragen hoch. Aktentasche voll mit fremden Papieren.' },
    tourist: { name: 'Verirrter Tourist', line: 'Fragt Detektive nach dem Weg. Nimmt den anderen.' },
    jogger: {
      name: 'Mitternachtsjogger',
      line: 'Wer so offensichtlich trainiert, wird nicht angehalten.',
      how: `Werde ${dodger}. Er rennt, weil er nicht bezahlt hat.`,
    },
    sweep: {
      name: 'Schornsteinfeger',
      line: 'Bringt Glück. Vor allem sich selbst.',
      how: `Werde ${climber}. Man trifft sich ständig auf denselben Dächern.`,
    },
    gent: {
      name: 'Feiner Herr',
      line: 'Unter der Melone: eine kleinere Melone.',
      how: `${medal('close-shave')} Vorsicht, Schnurrbart.`,
    },
    pearly: {
      name: 'Knopfkönig',
      line: 'Viertausend Knöpfe, und nicht einer davon ist leise.',
      how: `Werde ${artist}. So lange dauert das Annähen der Knöpfe.`,
    },
    beefeater: {
      name: 'Beefeater',
      line: 'Zählt jede Nacht die Kronjuwelen. Jedes Mal eins weniger.',
      how: `Werde ${jeweller}. Der Tower prüft keine Zeugnisse.`,
    },
    'phone-box': {
      name: 'Telefonzelle',
      line: 'Rührt sich nicht, bis du aufgelegt hast. Fasse dich kurz!',
      how: `${medal('ghost')} Nach einer Telefonzelle dreht sich keiner um.`,
    },
    snowman: {
      name: 'Schneemann',
      line: 'Perfekt bis etwa halb elf. Dann kommt die Sonne ums Eck.',
      how: 'Schaffe „Lichterfahrt“, den Winterauftrag in London. Karotte bitte selbst mitbringen.',
    },
    tulip: {
      name: 'Topftulpe',
      line: 'Bleibt, wo man sie hinstellt. Irgendwer gießt sie ständig.',
      how: 'Schaffe „Pollenflug“, den Frühlingsauftrag in London. Vorsicht, Bienen.',
    },
    'ice-cream': {
      name: 'Zwei Kugeln',
      line: 'Ein Eis jagt keiner. Für ein Eis steht man an.',
      how: 'Schaffe „Erdbeeren mit Sahne“, den Sommerauftrag in London. Meide die Sonne.',
    },
    bedsheet: {
      name: 'Hotelgespenst',
      line: 'Ein Laken, zwei Löcher, null Fantasie. Klappt jedes Mal.',
      how: 'Schaffe „Die Gespenstertour“, den Herbstauftrag in London. Das Hotel hätte gern sein Laken zurück.',
    },
    'dark-robes': {
      name: 'Die schwärzeste Robe',
      line: 'Lacht über die eigenen Witze. Niemand fragt, über welche.',
    },
    witch: { name: 'Mitternachtsrobe', line: 'Der Besen ist für Notfälle. Und für die Ecken.' },
    prisoner: {
      name: 'Streifen der Vorsaison',
      line: 'Verlässt die Insel, ohne auszuchecken.',
      how: `Werde ${dodger}. Das Boot ist auch noch nicht bezahlt.`,
    },
    seeker: {
      name: 'Ersatz-Sucher',
      line: 'Fängt alles, was klein ist und glänzt. Manchmal sogar im Spiel.',
      how: `Werde ${cracker}. In beiden Berufen braucht man flinke Finger.`,
    },
    armour: {
      name: 'Ritterrüstung',
      line: 'Steht seit Jahrhunderten im Flur. Quietscht genau einmal.',
      how: `${medal('grand-tour')} In jedem Schloss ist Platz für eine mehr.`,
    },
    stage: { name: 'Die Zugabe', line: 'Raus durch den Bühneneingang. Zum Umziehen blieb keine Zeit.' },
    pink: { name: 'Flucht in Pink', line: 'Wenn schon auffallen, dann farblich abgestimmt.' },
    roller: {
      name: 'Rollschuhdisco',
      line: 'Acht Rollen, keine Bremse.',
      how: `Werde ${dodger}. Auf Rollschuhen braucht man kein Ticket.`,
    },
    astronaut: {
      name: 'Rosa Raumanzug',
      line: 'Ein kleiner Schritt. Dann ein sehr langer Sprint.',
      how: `Werde ${cracker}. Der Helm schließt wie ein Tresor.`,
    },
    flamingo: {
      name: 'Poolparty',
      line: 'Der Flamingo hat nichts gesehen.',
      how: `${medal('double-trouble')} Halb für dich, halb für den Flamingo.`,
    },
    president: { name: 'Präsidenten-Weiß', line: 'Frische Rose im Knopfloch. Frag nicht, was sie überdeckt.' },
    usher: { name: 'Leih-Platzanweiser', line: 'Weiß und Gold, aus dem Wäschekorb mit der Aufschrift XXL.' },
    'grand-wig': {
      name: 'Erste-Reihe-Perücke',
      line: 'Bei so einer Perücke schaut keiner mehr auf den Bart.',
      how: `Werde ${dodger}. Die Perücke braucht einen eigenen Sitzplatz.`,
    },
    candelabra: {
      name: 'Tafelaufsatz',
      line: 'Drei Kerzen. Eine davon gibt immer als Erste auf.',
      how: `Werde ${cracker}. Der Bankettsaal hatte ein erstaunlich gutes Schloss.`,
    },
    weathercock: {
      name: 'Rathaus-Wetterhahn',
      line: 'Weiß immer, woher der Wind weht.',
      how: `${medal('gone-by-morning')} Bei Sonnenaufgang fehlte dem Dach der Hahn.`,
    },
    commuter: {
      name: 'Ganz normaler Pendler',
      line: 'Mantel, Aktentasche, buschiger Schwanz. Hier gibt es nichts zu sehen.',
    },
    goalie: { name: 'Ersatztorwart', line: 'Die Maske kommt über die Maske.' },
    inspector: {
      name: 'Prüfer mit Warnweste',
      line: 'Trägt ein Klemmbrett. Dem hat noch keine Tür der Stadt widersprochen.',
      how: `Werde ${dodger}. Wer Tickets kontrolliert, wird nicht kontrolliert.`,
    },
    'green-bin': {
      name: 'Biotonne',
      line: 'Abholung am Mittwoch. Weg ist sie am Dienstag.',
      how: `Werde ${cracker}. Gegen den Deckel ist ein Tresor ein Kinderspiel.`,
    },
    stacked: {
      name: 'Drei in einem Mantel',
      line: 'Der Obere redet. Der Untere läuft. Der Mittlere bereut das alles.',
      how: `${medal('grand-tour')} Zum Kartentragen braucht es drei.`,
    },
    'four-coats': {
      name: 'Vier Mäntel',
      line: 'Warm genug für Januar. Die Arme gehen erst im April wieder runter.',
      how: 'Schaffe „Schlittschuhe selbst mitbringen“, den Winterauftrag in Toronto. Zieh dich in Schichten an. In allen.',
    },
    'cherry-tree': {
      name: 'Kirschbaum',
      line: 'Viertausend Leute haben ihn fotografiert. Er hätte Eintritt nehmen sollen.',
      how: 'Schaffe „In voller Blüte“, den Frühlingsauftrag in Toronto. Der Vogel gehört dazu.',
    },
    'traffic-cone': {
      name: 'Baustellenkegel',
      line: 'Stand elf Wochen an derselben Ecke. Keiner hat gefragt, warum.',
      how: 'Schaffe „Baustellensaison“, den Sommerauftrag in Toronto. Irgendwann ist sie vorbei.',
    },
    pumpkin: {
      name: 'Kürbis',
      line: 'Vom Träger selbst ausgehöhlt. Er würde es wieder tun.',
      how: 'Schaffe „Winterspeck“, den Herbstauftrag in Toronto. Keine Kerze in die Nähe des Schwanzes.',
    },
  },
  vehicles: {
    standard: {
      taxi: { name: 'Gelbes Taxi', line: 'Leicht zu finden. Auch für die Polizei.' },
      bus: { name: 'Roter Bus', line: 'Gleich kommen drei davon auf einmal.' },
      underground: { name: 'Moderne Station', line: 'Vorsicht an der Bahnsteigkante.' },
      river: { name: 'Themsefähre', line: 'Die erwischt immer nur Mister X.' },
    },
    black: { name: 'Schwarzes Taxi', line: 'Kennt eine Abkürzung. Es ist keine.' },
    jack: {
      name: 'Union-Jack-Taxi',
      line: 'Unauffällig. Bei königlichen Hochzeiten.',
      how: `Werde ${sergeant}. Zu den Streifen gibt es eine Flagge dazu.`,
    },
    wartime: {
      name: 'Bus von 1941',
      line: 'Licht aus, Netze vor den Scheiben, trotzdem zu spät.',
      how: `Werde ${inspector}. Der Bus wartet seit 1941 auf einen.`,
    },
    christmas: {
      name: 'Weihnachtsbus',
      line: 'Jedes Lämpchen brennt. Nur den Halteknopf findet keiner.',
      how: `${medal('team-effort')} Einer muss die Leiter halten.`,
    },
    steam: {
      name: 'Dampflok-Station',
      line: 'Eröffnet 1863. Der Rauch zieht noch ab.',
      how: `Werde ${assistant}. Wer neu ist, fängt ganz unten an.`,
    },
    barge: {
      name: 'Königliche Barke',
      line: 'Braucht acht Ruderer. Du hast eine Aktentasche.',
      how: `${medal('river-rat')} Ratten reisen erster Klasse.`,
    },
  },
  room: {
    title: 'Kleiderschrank',
    close: 'Schrank schließen',
    worlds: 'Welt',
    world: (theme) => (theme === 'classic' ? 'London' : themes[theme].name),
    inUse: 'Im Einsatz',
    owned: 'Gehört dir',
    locked: 'Noch nicht deins',
    disguises: 'Verkleidungen',
    disguisesFor: (culprit) => `Verkleidungen für ${culprit.name}`,
    disguisesNote: 'Die siehst nur du. Die Detektive sehen immer die erste.',
    vehicles: 'Fahrzeuge',
    fleet: 'Dein Fluchtfuhrpark',
    garage: { taxi: 'Taxis', bus: 'Busse', underground: 'U-Bahn', river: 'Themse' },
    fleetNote: 'Er ist unterwegs, sobald du Mister X spielst. Detektive kriegen die Standardausführung.',
  },
};

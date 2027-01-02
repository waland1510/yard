import type { Wording } from '../wording';
export const midnight: Wording['midnight'] = {
  campaign: 'Kampagne',
  title: 'Die Verschwörung um Mitternacht',
  chapter: 'Kapitel',
  objective: 'Auftrag',
  evidence: 'Beweis',
  start: 'Auftrag starten',
  replay: 'Erneut spielen',
  next: 'Nächstes Kapitel',
  retry: 'Noch einmal',
  solved: 'Fall gelöst',
  secured: 'Beweis gesichert',
  failed: 'Auftrag gescheitert',
  exceeded: 'Ticketlimit überschritten',
  late: 'Frist verpasst',
  back: 'Zum Menü',
  locked: 'Gesperrt',
  rewards: 'Belohnungen',
  undercover: 'Verdeckt',
  pin1: 'Der Laternenanzünder',
  pin1Goal: 'Schließe Kapitel 2 von „Die Verschwörung um Mitternacht“ ab.',
  pin2: 'Die Nachtwache',
  pin2Goal: 'Schließe Kapitel 5 von „Die Verschwörung um Mitternacht“ ab.',
  open: 'Zur Garderobe',
  detective: 'Dein Team muss Mr. X fassen.',
  escape: 'Entkomme als Mr. X.',
  coat: {
    name: 'Der Uhrmacher',
    line: 'Ein nachtblauer Mantel und eine Uhr, die niemals zwölf schlägt.',
    how: 'Schließe „Die Verschwörung um Mitternacht“ ab.',
  },
  chapters: [
    {
      name: 'Die letzte Post',
      brief:
        'Ein Schaffner steigt mit einem leeren Koffer aus dem Zug aus Edinburgh. Im gestohlenen Umschlag stehen die morgigen Streifenpläne. Schnapp den Kurier vor dem Verkauf.',
      limit: '',
      clue: 'Ein zerrissener Gepäckschein. Jemand hat Fach 13 rot eingekreist.',
    },
    {
      name: 'Der dreizehnte Schlüssel',
      brief:
        'Im Fach klingelt ein Telefon. „Voss überwacht jeden Bahnsteig.“ Nimm den Anruf oben an und bleib an der Oberfläche.',
      limit: 'Fahre nicht mit der U-Bahn.',
      clue: 'Ein Messingschlüssel mit dem Namen eines Kinos am Piccadilly.',
    },
    {
      name: 'Im Rampenlicht',
      brief:
        'Der Schlüssel öffnet den Vorführraum. Auf der Leinwand kopiert Inspektor Voss den Streifenplan. Seine Leute durchsuchen die Nachtbusse.',
      limit: 'Nutze höchstens zwei Bustickets.',
      clue: 'Ein Filmstreifen. Im letzten Bild gibt Voss deinem Doppelgänger einen Mantel.',
    },
    {
      name: 'In fremder Haut',
      brief:
        'Zieh den Mantel an. Nur deine Kontaktfrau kennt deine Tarnung. Lenk die Streife ab, während sie den Filmvorführer aus Waterloo holt.',
      limit: 'Nutze keinen Doppelzug.',
      clue: 'Die Aussage des Vorführers. Voss will die Bank um Mitternacht ausräumen.',
    },
    {
      name: 'Der stille Tresor',
      brief:
        'Zurück beim Team hörst du es im Tresor ticken. Ein Schlosser trägt die zweite Hälfte des Zeitzünders bei sich. Fasse ihn rechtzeitig.',
      limit: 'Fasse ihn bis einschließlich Runde 18.',
      clue: 'Ein Zifferblatt ohne Zeiger. Die Drähte führen zur Telefonzentrale der Polizei.',
    },
    {
      name: 'Funkstille',
      brief:
        'Voss hört die Zentrale ab. Schleuse die Aufnahme verdeckt aus dem Tower. Jedes Geheimticket gefährdet einen Kontakt.',
      limit: 'Nutze höchstens ein Geheimticket, Fähren zählen mit.',
      clue: 'Eine Wachswalze. Deine Stimme schickt alle Streifen nach Westminster.',
    },
    {
      name: 'Fehlalarm',
      brief:
        'Die Stimme wurde zusammengeschnitten. Voss schickt einen Lockvogel zum Parlament und lässt das Gold verladen. Deine Taxifahrer verschwinden einer nach dem anderen.',
      limit: 'Nutze höchstens fünf Taxitickets.',
      clue: 'Ein Frachtbrief. Beim letzten Glockenschlag legt ein Kahn an der Tower Bridge ab.',
    },
    {
      name: 'Eine Minute vor zwölf',
      brief:
        'Die Brücke öffnet sich. Voss hat das Gold und einen gefälschten Befehl mit deiner Unterschrift. Fasse ihn lebend, bevor der Kahn entkommt.',
      limit: '',
      clue: 'Ein unterschriebenes Geständnis. Um Mitternacht liegt das Gold wieder im Tresor. Im Morgengrauen bekommt der Schaffner seinen Koffer zurück.',
    },
  ],
};

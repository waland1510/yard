import * as at from '../../core/landmark-nodes';
import type { Show } from '../../core/radio-lines';

const script: Show['script'] = {
  opening: [
    [
      'Votre attention, s’il vous plaît. Un raton laveur est entré dans le réseau sans payer.',
      'Ah, c’est donc pour lui, les portillons.',
    ],
    ['Bonsoir. Le trafic est normal sur l’ensemble du réseau.', 'Vite, que quelqu’un prenne une photo.'],
    ['Bienvenue à bord. Aucun retard à signaler.', 'Il se passe quelque chose. Ils ne disent jamais ça.'],
    ['Attention. Un petit voyageur se cache sous un siège.', 'Enfin quelqu’un qui a trouvé une place.'],
    ['Surveillez vos repas, s’il vous plaît.', 'Vous avez un sandwich de retard.'],
    ['On signale des bruits aux portillons.', 'Quatre pattes. Un billet. Ça me va.'],
  ],
  taxi: [
    ['Le suspect est parti à vélo.', 'Ses pattes ne touchent pas les pédales. Il double quand même le tram.'],
    ['Il manque un vélo à la borne.', 'Le seul qui avait ses deux pédales. Il a l’œil, l’animal.'],
    [
      'La piste cyclable est bloquée par une camionnette en stationnement.',
      'C’est toujours la même. Elle y reçoit son courrier.',
    ],
    ['Les voyageurs pressés sont invités à prendre un vélo.', 'Première annonce honnête depuis des années.'],
    ['Rapportez les vélos à une borne.', 'Va expliquer ça à quelqu’un qui vit dans un arbre.'],
  ],
  bus: [
    ['Prochain tram dans deux minutes.', 'Ça fait deux minutes depuis mardi.'],
    ['Ce tram repart en sens inverse. Merci de votre souplesse.', 'J’étais à un arrêt de chez moi.'],
    ['Le suspect est monté dans un tram.', 'Repassez dans une heure. Il sera toujours au même feu.'],
    [
      'Nous sommes arrêtés derrière une voiture qui tourne à gauche.',
      'J’ai déjà soufflé des bougies derrière cette voiture.',
    ],
    ['Le tram avance très bien.', 'Quelqu’un le pousse ?'],
  ],
  underground: [
    [
      'Arrêt prolongé en station, afin que le train de devant se sente apprécié.',
      'Moi aussi, j’aimerais me sentir apprécié. Chez moi.',
    ],
    ['Ce retard est dû à un retard antérieur.', 'En remontant assez loin, on tombe sur un cheval.'],
    [
      'Le suspect est dans le métro. Merci de ne pas gêner la fermeture des portes.',
      'C’est lui qui les bloque. Avec la queue.',
    ],
    ['Ce train va maintenant rouler au pas.', 'Une dame avec une poussette vient de nous doubler. Elle a fait coucou.'],
    ['Restez derrière la ligne jaune.', 'Et en langue raton, ça donne quoi ?'],
  ],
  streak: [
    ['Encore {ride.un}. Cela en fait {n} d’affilée.', '{N} ! Moi, un seul me suffirait.'],
    ['Le suspect a pris {ride.le} {n} fois de suite.', 'Et payé une fois. La correspondance est valable deux heures.'],
    [
      '{Ride}, {ride} et {ride}. Nous le remercions de sa fidélité.',
      'Je suis fidèle depuis 1986. Personne ne m’a jamais remercié.',
    ],
  ],
  secret: [
    [
      'Des navettes de remplacement circulent. Nous ne pouvons pas dire où.',
      'J’étais dedans. Moi non plus, je ne peux pas le dire.',
    ],
    ['Le suspect est monté dans une navette.', 'Alors il est aussi perdu que nous.'],
    ['Les navettes s’arrêtent de l’autre côté de la rue.', 'Il y a toujours un autre côté de la rue.'],
    ['Nous avons perdu le suspect.', 'Voyez aux objets trouvés. C’est ouvert le jeudi, jusqu’à jeudi environ.'],
    ['Pour rejoindre la navette, suivez les flèches.', 'Quelqu’un a scotché la flèche sur un pigeon.'],
    ['Aucun itinéraire disponible.', 'Il a donc la même appli que nous.'],
  ],
  double: [
    ['Deux trams entrent en station.', 'Quarante minutes sans rien, et voilà les deux.'],
    ['Le suspect s’est déplacé deux fois en un seul tour.', 'Forcément, le premier était plein.'],
    ['Voici le prochain tram. Et voici le suivant.', 'Et après ça, plus rien jusqu’au printemps.'],
    ['Notre voyageur a réussi deux correspondances.', 'Il donne des cours ?'],
  ],
  sighting: [
    ['Trafic interrompu {where} : un raton laveur est sur les voies.', 'Il a la priorité. Il arrive par la droite.'],
    ['{X} a été aperçu {where}. Prière de ne pas le nourrir.', 'Trop tard. Il a mon sandwich.'],
    ['Le raton laveur qui se trouve {where} est attendu au guichet.', 'Il y est déjà passé. Il a mangé les tickets.'],
    ['{X}, {where}. Des retards sont à prévoir.', 'On les a prévus. On les prévoit. On les prévoira.'],
    ['Le suspect est {where}. Il porte un masque noir.', 'C’est sa tête.'],
    ['Une queue rayée signalée {where}.', 'Des nouvelles du reste de l’animal ?'],
    ['Un voyageur demande de l’aide {where}.', 'S’il demande des frites, dis non.'],
  ],
  arrive: [
    ['{Mate} arrive {where}.', 'Quelqu’un est arrivé ? Notez la date.'],
    ['Arrivée {where} : {mate}.', 'À l’heure ? Dans cette ville ? Il y a erreur sur la personne.'],
    [
      '{Mate} est {where}. Aucune correspondance n’est assurée.',
      'J’attends la mienne depuis 1974. À force, on s’écrit.',
    ],
    ['{Mate} a rejoint {place.le}. Merci de votre patience.', 'Je n’ai jamais dit que j’étais patient.'],
  ],
  'last-ticket': [
    ['{Mate} n’a plus qu’un {ride.ticket}.', 'Surtout, ne pas le plier. Le composteur se vexe.'],
    ['Dernier {ride.ticket} pour {mate}.', 'Moi, je l’encadrerais.'],
  ],
  'out-of-tickets': [
    ['{Mate} n’a plus un seul {ride.ticket}. En vente à tout distributeur en état de marche.', 'Donc, nulle part.'],
    ['{Ride.le}, c’est terminé pour {mate}.', 'À pied, ça va plus vite. J’ai fait la course. Deux fois.'],
  ],
  quiet: [
    ['Le suspect n’a pas été vu depuis {n} tours.', 'Le bus non plus.'],
    ['Nous n’avons aucune information à vous communiquer.', '{N} tours sans information. C’est ça, l’information.'],
    [
      '{N} tours sans apparition. Nous vous remercions de votre patience.',
      'Arrêtez de me remercier. Je vais y prendre goût.',
    ],
  ],
  soon: [
    ['Le suspect sera visible au prochain arrêt.', 'Je le croirai quand je verrai ses rayures.'],
    ['Éloignez-vous de la bordure du quai. Un raton laveur est en approche.', 'Tenez bien vos sandwichs.'],
    ['Prochaine arrivée : un raton laveur, dans deux minutes.', 'Jeudi, donc.'],
  ],
  late: [
    ['Encore {rounds} avant la fin du service.', 'Parce qu’il avait commencé ?'],
    ['Ceci est le dernier train. Plus {rounds.que}.', 'Après, c’est le bus de nuit. Prenez une couverture.'],
    ['{Rounds}, et ce sera tout. Veillez à ne rien oublier à bord.', 'J’ai un bonnet, un café froid et des opinions.'],
    ['Nous approchons du terminus. Encore {rounds}.', 'Cette moustache, je ne l’avais pas au départ.'],
  ],
  idle: [
    ['L’escalator de cette station est désormais un escalier.', 'C’était déjà un escalier à mon mariage.'],
    [
      'Cette station sera fermée ce week-end. Et le week-end prochain.',
      'Dites-nous plutôt quand elle ouvre. Ça ira plus vite.',
    ],
    ['Les travaux seront terminés au printemps.', 'Vous remarquerez qu’ils ne disent jamais lequel.'],
    [
      'Merci d’avancer jusqu’au fond du véhicule.',
      'Personne n’a jamais vu le fond. Si ça se trouve, il y a des gens qui y vivent.',
    ],
    ['Nous rappelons aux voyageurs que la politesse est de rigueur.', 'Ce matin, j’ai dit pardon à une porte.'],
    ['Votre avis nous intéresse.', 'J’en ai envoyé un en 1994. Il est dans le tram.'],
    ['Une moufle a été rapportée aux objets trouvés.', 'La main gauche. C’est toujours la main gauche.'],
    ['De la neige est attendue cet hiver.', 'Ne le dites pas aux trams. Ils vont paniquer.'],
    ['Il est 8\u00a0h\u00a052.', 'Il était déjà 8\u00a0h\u00a052 il y a une heure.'],
    ['La prochaine annonce suivra sous peu.', 'C’est ma préférée.'],
  ],
};

const places: Show['places'] = {
  [at.REGENTS_PARK]: [['High Park. Les cerisiers sont en pleine floraison.', 'C’était hier. C’est toujours hier.']],
  [at.MARYLEBONE]: [
    ['Avenue Danforth. Les terrasses sont ouvertes.', 'Il fait quatre degrés. Tout le monde est en short.'],
  ],
  [at.BAKER_STREET]: [
    ['Mirvish Village. Deux mille ampoules sur un seul magasin.', 'Et mon arrêt de bus est dans le noir.'],
  ],
  [at.CAMDEN_MARKET]: [
    ['Kensington Market. Merci de ne pas déplacer la voiture garée.', 'Aucun risque. Il y a un arbre dedans.'],
  ],
  [at.KINGS_CROSS]: [['Union Station. Veuillez suivre la signalétique provisoire.', 'Je l’ai suivie. Me revoilà.']],
  [at.NOTTING_HILL]: [
    [
      'Cabbagetown, quartier historique. On y faisait pousser des choux.',
      'J’ai demandé un chou. Il n’y a plus que du kale.',
    ],
  ],
  [at.HYDE_PARK]: [
    [
      'Centre Island. Merci de ne pas rater le dernier ferry.',
      'Mon oncle l’a raté. Maintenant, il est gardien de phare.',
    ],
  ],
  [at.OXFORD_CIRCUS]: [
    ['Yonge-Bloor. Laissez descendre avant de monter.', 'Personne n’est jamais descendu. On échange juste nos places.'],
  ],
  [at.CHINATOWN]: [
    [
      'Chinatown. Correspondance avec le tram de Spadina.',
      'Commandez des raviolis. Vous avez même le temps pour un dessert.',
    ],
  ],
  [at.PICCADILLY_CIRCUS]: [
    [
      'Sankofa Square. La place portait autrefois un autre nom.',
      'Moi, je dis encore l’ancien. À mon âge, une place, ça ne s’apprend qu’une fois.',
    ],
  ],
  [at.TRAFALGAR_SQUARE]: [
    ['Nathan Phillips Square. Les grandes lettres disent TORONTO.', 'C’est pour que les trams sachent où s’arrêter.'],
  ],
  [at.COVENT_GARDEN]: [
    [
      'Marché St. Lawrence. Spécialité : le sandwich au bacon.',
      'La seule chose de cette ville qui arrive quand on la demande.',
    ],
  ],
  [at.LEICESTER_SQUARE]: [
    [
      'King West. Le festival de cinéma projette « Le Long Retard ».',
      'Quatre heures. J’ai cru que c’était l’info trafic.',
    ],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    [
      'Musée royal de l’Ontario. Le squelette du hall est celui d’une baleine bleue.',
      'Je croyais que c’était le dernier de la file d’attente.',
    ],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      'Casa Loma. Un château de quatre-vingt-dix-huit pièces.',
      'Le propriétaire n’avait plus les moyens. Il a déménagé. Très Toronto.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [
    [
      'Harbourfront. La patinoire est ouverte.',
      'La machine qui lisse la glace est le seul véhicule à l’heure dans cette ville.',
    ],
  ],
  [at.MILE_END]: [['Distillery District. Attention aux pavés.', 'Onze mariages par jour, et une seule photo.']],
  [at.WESTMINSTER]: [
    [
      'Ancien hôtel de ville. Réglez votre montre sur l’horloge.',
      'Je l’ai fait. Je suis arrivé au boulot en avance. D’une semaine.',
    ],
  ],
  [at.TOWER_BRIDGE]: [
    ['Le pont de Cherry Street est levé pour laisser passer un bateau.', 'Le bateau est passé mardi.'],
  ],
  [at.TOWER_HILL]: [['Fort York. Assiégé depuis 1813.', 'Par des résidences de standing.']],
  [at.ST_PAULS]: [['Le SkyDome. Il porte désormais un autre nom.', 'Ah bon ? Personne ne m’a prévenu.']],
  [at.BANK]: [['Bay Street. La Bourse est fermée.', 'L’ascenseur aussi.']],
  [at.LIVERPOOL_STREET]: [
    ['Eglinton. La nouvelle ligne est ouverte.', 'Mon petit est né au premier coup de pelle. Aujourd’hui, il se rase.'],
  ],
  [at.WATERLOO]: [
    ['L’Expo. Beurre frit en vente au pied de la grande roue.', 'Une bouchée, et on sent l’été qui s’en va.'],
  ],
  [at.BOND_STREET]: [
    [
      'Yorkville. Merci de ne pas vous appuyer sur les voitures de sport.',
      'J’y ai pris un café, une fois. Je le rembourse encore.',
    ],
  ],
  [at.BATTERSEA]: [
    [
      'La centrale Hearn. Plus de courant, mais une très haute cheminée.',
      'Quelqu’un a un projet pour elle. Il y a toujours quelqu’un.',
    ],
  ],
  [at.HOLBORN]: [
    ['Osgoode Hall. Les grilles ont été posées pour empêcher les vaches d’entrer.', 'Pour les vaches, ça a marché.'],
  ],
};

const sofa: Show['sofa'] = [
  ['{Mate}, combien d’étoiles pour cette arrestation ?', 'Quatre. On a un peu attendu.'],
  ['Où avez-vous attrapé le suspect ?', '{Where}. On attendait le tram tous les deux.'],
  ['Le raton laveur était-il à l’heure ?', 'En avance. Personne ne savait quoi faire.'],
  ['Qu’a dit le suspect ?', 'Il a demandé si son ticket était encore valable.'],
  ['Recommanderiez-vous cette poursuite à un proche ?', 'Seulement s’il a une voiture.'],
  ['Notre signalétique vous a-t-elle été utile ?', 'On a trouvé un panneau. Il indiquait un mur.'],
  ['Y a-t-il quelque chose dans la boîte à idées ?', 'Lui. Il y habite.'],
  ['Veuillez indiquer le motif de votre retard.', 'Raton laveur.'],
  ['Comment le reconnaître ?', 'Il se lavait les mains dans mon café.'],
  ['Un conseil pour les voyageurs ?', 'Faites deux nœuds au sac de muffins.'],
];

const standBy: Show['standBy'] = {
  title: 'Trafic interrompu',
  notes: [
    'Nous vous prions de nous excuser pour la gêne occasionnée. Le raton laveur, non.',
    'Des navettes ramèneront les détectives chez eux. Un jour.',
    'On l’a vu pour la dernière fois dans un tram. Il ne peut pas être bien loin.',
    'Vérifiez votre poubelle verte. Puis vérifiez qui tient le couvercle.',
    'Merci de votre patience. Nous l’avons entièrement consommée.',
    'La poursuite reprendra dans deux minutes.',
  ],
};

export const transit: Show = {
  live: 'ALERTE',
  host: 'Haut-parleur',
  foil: 'Gord',
  channel: 'Annonces en station',
  sofaTitle: 'Enquête de satisfaction',
  sofa,
  standBy,
  script,
  places,
};

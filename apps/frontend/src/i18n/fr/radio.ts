import {
  BAKER_STREET,
  BANK,
  BOND_STREET,
  BUCKINGHAM_PALACE,
  CAMDEN_MARKET,
  CHINATOWN,
  COVENT_GARDEN,
  HOLBORN,
  HYDE_PARK,
  KINGS_CROSS,
  LEICESTER_SQUARE,
  LIVERPOOL_STREET,
  MARYLEBONE,
  MILE_END,
  OXFORD_CIRCUS,
  PICCADILLY_CIRCUS,
  REGENTS_PARK,
  ST_PAULS,
  TOWER_BRIDGE,
  TOWER_HILL,
  TRAFALGAR_SQUARE,
  WATERLOO,
  WESTMINSTER,
} from '../../core/landmark-nodes';
import type { RadioFacts, RadioScript } from '../../core/radio-lines';
import type { ThemeName } from '../../core/theme-registry';
import type { Words } from '../facts';
import type { Wording } from '../wording';
import { que, slots } from './grammar';
import { show } from './live-show';
import { inWords, rounds } from './numbers';
import { called, fugitiveGender } from './people';
import { placeOf, placeSlots } from './places';
import { themes } from './themes';
import { rideSlots } from './tickets';
import { transit } from './transit-show';

/** `{il}` is the fugitive, il or elle. */
function words({ theme, ride, stop, mate, count, roundsLeft }: RadioFacts): Words {
  const place = stop && placeOf(stop);
  return {
    il: fugitiveGender(theme) === 'f' ? 'elle' : 'il',
    x: themes[theme].culprit,
    ...(ride && rideSlots('ride', theme, ride)),
    n: count === undefined ? undefined : inWords(count),
    ...(place && placeSlots('place', place)),
    where: place?.where,
    ...(mate && slots('mate', { '': mate.name, le: called(mate).le })),
    ...(roundsLeft !== undefined && slots('rounds', { '': rounds(roundsLeft), que: que(rounds(roundsLeft)) })),
  };
}

const temperament: Wording['radio']['temperament'] = {
  veteran: 'trente ans de maison',
  rookie: 'première semaine',
  stickler: 'à cheval sur le règlement',
  theorist: 'a une théorie',
  hungry: 'n’a pas déjeuné',
  fugitive: 'sur votre fréquence',
};

const shared: RadioScript = {
  opening: {
    veteran: [
      'Essai radio. Si vous m’entendez, tâchez d’avoir l’air moins contents.',
      'Piles neuves. Toujours ce grésillement. En route.',
      'Les sorties d’abord. On les oublie toujours.',
    ],
    rookie: [
      'Allô, allô ? Ça marche ? J’ai toujours rêvé de dire « à vous ». À vous !',
      'On m’entend ? Bien. C’était ma voix assurée.',
      'Un indice ! Ah. C’est ma trace de pas.',
    ],
    stickler: [
      'À toutes les unités : ce canal est réservé au service. Et au subjonctif.',
      'Lancez vos chronos. Et cessez de siffler.',
      'Une voix à la fois. La mienne d’abord.',
    ],
    theorist: [
      'Je sais déjà comment ça finit. C’est le milieu qui est flou.',
      'Et si le premier coup était un message ? Pour qui ?',
      'J’ai deux théories. Laissez-moi en trouver une troisième.',
    ],
    hungry: [
      'Avant de commencer, quelqu’un a prévu des sandwichs ? Non ? C’est du joli.',
      'Prenez la carte. Je tiens mes tartines.',
      'Si on finit avant six heures, je connais une bonne adresse.',
    ],
    fugitive: [
      'Bonsoir à tous. Ne vous occupez pas de moi. J’écoute pour les dialogues.',
      'Je vous entends respirer. Déjà les nerfs ?',
      'Je vous laisse de l’avance ? Trop tard.',
    ],
  },
  streak: {
    veteran: [
      'Encore {ride.le}. Soit {il} fait des économies, soit {il} est {x:perdu|perdue}.',
      '{Ride.le}, {n} fois de suite. J’ai connu des mariages moins fidèles.',
    ],
    rookie: [
      'Ça fait {n} fois {ride.le} ! C’est un indice ? On dirait un indice !',
      'Et de {n} ! Encore {ride.un} et je gagne une livre au pari du commissariat.',
    ],
    stickler: [
      'Encore {ride.le}. {N} fois d’affilée. J’ai ouvert une colonne exprès.',
      'Toujours {ride.le}. Quelqu’un, quelque part, remplit sa carte de fidélité.',
    ],
    theorist: [
      '{Ride.le}, {n} fois. Ça forme un mot. Une minute. Ça forme « {ride} ».',
      'Personne ne prend {ride.le} {n} fois par hasard. Sauf ma tante.',
    ],
    hungry: [
      'Encore {ride.le} ? Moi, je ne pourrais pas manger {n} fois la même chose. Enfin, si.',
      '{Ride.le}, {n} fois. Même moi, je change de garniture.',
    ],
  },
  secret: {
    veteran: [
      'Incognito. De mon temps, les truands avaient la politesse de faire la queue.',
      '{Il} brouille les pistes. Le contraire m’aurait {me:vexé|vexée}.',
    ],
    rookie: [
      '{Il} a caché son ticket ! {Il} a le droit ? {Il} a le droit. D’accord.',
      'Dans mon carnet, j’ai écrit « mystère » et je l’ai souligné deux fois.',
    ],
    stickler: [
      'Moyen de transport non précisé. Il existe un arrêté là-dessus. Il est de moi.',
      'Mon formulaire a une case pour ça. Elle s’appelle « autre ».',
    ],
    theorist: [
      '{Il} nous cache quelque chose. C’est exactement ce qu’{il} veut nous faire croire.',
      'Ça peut être n’importe quoi. C’est déjà une piste.',
    ],
    hungry: [
      '{Il} ne dit pas comment {il} voyage. Moi, c’est pareil avec les biscuits.',
      'Aucune idée du trajet. Rien à voir, mais qui a pris mon thermos ?',
    ],
    fugitive: [
      'Comment j’ai voyagé ? Confortablement, merci.',
      'Je vous montrerais bien mon ticket, mais nous serions tous gênés.',
      'Un peu de mystère, ça entretient la flamme.',
      'Gardez le billet. Je garde l’histoire.',
    ],
  },
  double: {
    veteran: [
      'Deux déplacements d’un coup. Moi, je n’ai plus cette santé depuis le couronnement.',
      '{x:Pressé|Pressée}, hein ? Tant mieux. Les gens pressés se prennent les pieds dans le tapis.',
    ],
    rookie: [
      '{Il} a joué deux fois ! Je n’avais pas fini de noter la première !',
      'On a le droit de jouer deux fois, nous ? Non ? Je demandais, c’est tout.',
    ],
    stickler: [
      'Deux tours. J’ai vérifié le règlement : c’est permis. J’ai quand même écrit une lettre.',
      'Deux tours pour une seule personne. Certains d’entre nous ont appris à partager.',
    ],
    theorist: [
      'Deux déplacements. L’un des deux est un leurre. Voire les deux. Il me faut une plus grande nappe.',
      'Deux coups d’affilée. {Il} sait que je touchais au but.',
    ],
    hungry: [
      'Bouger deux fois ? Moi aussi, j’ai bougé deux fois aujourd’hui. Vers la bouilloire.',
      'Deux d’un coup. C’est exactement ma méthode au buffet.',
    ],
    fugitive: [
      'Deux pas quand vous en faites un. Suivez, voyons.',
      'J’aurais bien attendu, mais vous étiez si confortablement installés.',
      'Vous avez cligné des yeux. Deux fois.',
    ],
  },
  sighting: {
    veteran: [
      '{x:Vu|Vue} {where}. Et moi qui ai mis les mauvaises chaussures.',
      '{X} {where}, tranquille comme Baptiste. Trente ans de métier, et ça pique toujours.',
      '{Where}. Bravo. Encore un coin de Londres dont je ne profiterai plus jamais.',
      '{Where}. Voyez qui part quand on arrive.',
    ],
    rookie: [
      '{x:Vu|Vue} {where} ! Je sais où c’est ! À peu près ! J’y cours !',
      'C’est {x:lui|elle} ! {Where} ! En vrai, {il} est plus {x:grand|grande} que sur l’affiche !',
      '{Where} ! C’est sur mon plan ! C’est juste sous mon pouce !',
      '{Where} ! Je m’en charge ! Le nord, c’est par où déjà ?',
    ],
    stickler: [
      'Apparition {where}, consignée à l’encre. Que personne ne touche à rien.',
      '{Where}. J’ai planté une punaise dans le plan. Puis une deuxième, pour insister.',
      '{x:Vu|Vue} {where}. Notez l’heure. Non, l’heure exacte.',
      '{Where}. Notez l’heure avant de courir.',
    ],
    theorist: [
      '{Where}. Je l’avais entouré. J’avais tout entouré, mais quand même.',
      '{Where}. Exactement ce que j’avais prévu, à l’endroit près.',
      '{Where}. Bon sang, mais c’est bien sûr ! Enfin, maintenant qu’on me le dit.',
      '{Where}. Ça explique le premier coup. Ou presque.',
    ],
    hungry: [
      '{Where} ? Il y a une bonne boulangerie par là. Je le signale pour raisons de service.',
      '{x:Vu|Vue} {where}. Que personne ne mange rien avant que j’arrive.',
      '{Where}. J’y étais à midi. Enfin, j’y aurais été, si on m’avait laissé un midi.',
      '{Where}. J’y vais les yeux fermés, à l’odeur du café.',
    ],
    fugitive: [
      'Oui, c’était moi, {where}. Je vous ferais bien coucou, mais vous iriez le noter.',
      '{Where}, et j’espère qu’on a pris mon meilleur profil.',
      'Charmant endroit, {place.le}. Je le recommande à tous ceux qu’on ne poursuit pas.',
      'Vous savez enfin où j’étais. Félicitations, vous voilà historiens.',
      'Il vous plaît, mon manteau ? Je l’ai mis exprès pour vous.',
      '{Where}. J’espère que c’est mon bon profil.',
    ],
  },
  arrive: {
    veteran: [
      'Je suis {where}. Mes genoux arrivent dans dix minutes.',
      '{Place}. J’ai arrêté un type ici, autrefois. Il m’envoie encore ses vœux.',
    ],
    rookie: [
      'Je suis {where} ! Je tiens la position ! C’est bien comme ça qu’on tient une position ?',
      'Un touriste m’a demandé son chemin {where} ! Je vous l’ai envoyé !',
    ],
    stickler: [
      'En position {where}. J’ai prié un pigeon de circuler.',
      '{Place}, et personne ne tient sa droite. J’en ai pour la nuit.',
    ],
    theorist: [
      'Je suis {where}. Il y a quelque chose qui cloche. Ou alors ce sont les égouts.',
      '{Place}. À la place de {x}, c’est le dernier endroit où je viendrais. Donc, j’y suis.',
    ],
    hungry: [
      'Me voilà {where}. Je commence par fouiller la boulangerie. À fond.',
      '{Place} : secteur sécurisé. Mon chocolat chaud aussi. Pas d’autres questions.',
    ],
  },
  colleague: {
    veteran: [
      '{Mate.le} est {where}. Le tourisme, c’est le dimanche.',
      '{Mate.le} est {where}. S’il y a un banc, gardez-le-moi.',
    ],
    rookie: [
      '{Mate.le} a droit {place.a}, et moi à une poubelle et un lampadaire. Je ne suis pas {me:jaloux|jalouse}. J’apprends.',
      '{Mate}, je te vois {where} ! Je te fais coucou ! Ah. Ce n’est pas toi.',
    ],
    stickler: [
      '{Mate}, quitte à te montrer {where}, rentre ta chemise. Les gens prennent des photos.',
      'Je note : {mate.le}, {place}, quatre minutes de retard. Oui, il y a un horaire.',
    ],
    theorist: [
      '{Mate.le} est {where}. Le triangle est complet. Ne demandez pas quel triangle.',
      '{Mate.le} {where}, moi ici. {X} est entre les deux. Comme à peu près tout Londres.',
    ],
    hungry: [
      '{Mate}, tant que tu es {where}, rapporte-moi un truc avec des frites.',
      '{Mate.le} est {where}. Il y a un café au coin. Je dis ça, je ne dis rien.',
    ],
  },
  'last-ticket': {
    veteran: ['Plus qu’un {ride.ticket}. Je le garde pour une occasion qui mérite que je me lève.'],
    rookie: ['Il ne me reste qu’un {ride.ticket} ! Je croyais que c’étaient des souvenirs, moi !'],
    stickler: ['Un {ride.ticket} restant. Il est dans une enveloppe marquée « ticket ».'],
    theorist: ['Mon dernier {ride.ticket}. {X} veut que je l’utilise. Donc non. Sauf si c’est ce qu’{il} veut.'],
    hungry: ['Il me reste un {ride.ticket}. Je l’ai retrouvé dans un friand.'],
  },
  'out-of-tickets': {
    veteran: ['Plus un seul {ride.ticket}. La marche, c’est bon pour la santé. Ce sont les gens assis qui le disent.'],
    rookie: ['Je n’ai plus de {ride.tickets} ! Il y a un formulaire ? Il y a un formulaire, c’est ça ?'],
    stickler: ['Mes {ride.tickets} sont épuisés. J’ai gardé les souches. Dans l’ordre.'],
    theorist: ['Panne de {ride.tickets}. {Il} ne devinera jamais mon prochain coup. Moi non plus.'],
    hungry: ['Plus de {ride.tickets}. J’ai fait toutes mes poches. J’ai trouvé un bonbon, cela dit.'],
  },
  quiet: {
    veteran: [
      '{N} tours sans rien. J’ai gardé des statues plus bavardes.',
      'Pas un bruit. Soit {il} est très {x:fort|forte}, soit {il} dort. Moi, je suis à deux doigts de dormir.',
    ],
    rookie: [
      'C’est très calme. C’est toujours aussi calme ? Je peux fredonner, sinon.',
      'J’ai filé un suspect pendant dix minutes. C’était une boîte aux lettres.',
    ],
    stickler: [
      '{N} tours sans apparition. J’ai classé mes soupçons par ordre alphabétique.',
      'Toujours rien. Et merci d’arrêter de signaler des chats.',
    ],
    theorist: [
      '{N} tours de silence. Ça, ce n’est pas du silence. C’est quelqu’un qui se tait.',
      'Et si {x} était l’un de nous ? J’ai fait une liste. J’étais dessus.',
    ],
    hungry: [
      'Rien depuis {n} tours. La seule chose qui grogne ici, c’est mon estomac.',
      '{x:S’il|Si elle} est au chaud devant un menu, je le prends très mal.',
    ],
    fugitive: [
      'Quel calme, ce soir. On entendrait tomber un indice. Toujours rien ?',
      'Vous cherchez encore ? J’ai eu le temps de lire le journal. On y parle de moi.',
      'Dites quelque chose, quelqu’un. La nuit est longue, et vous êtes ma seule émission.',
    ],
  },
  soon: {
    veteran: ['{Il} refait surface au prochain tour. Enfilez vos chaussures. Les deux, si possible.'],
    rookie: ['Au prochain tour, on {x:le|la} voit ! Je me suis même {me:recoiffé|recoiffée} !'],
    stickler: [
      'Apparition prévue au prochain tour. À vos crayons, je vous prie.',
      'Un tour avant la prochaine apparition. Interdiction de cligner des yeux. C’est un ordre.',
    ],
    theorist: [
      'Au prochain tour, on saura. Jusque-là, j’ai raison.',
      '{Il} montre son visage au prochain tour. J’ai dessiné ce que j’attends. C’est surtout un chapeau.',
    ],
    hungry: ['{Il} arrive d’une minute à l’autre. On m’a dit ça aussi de ma tourte, il y a deux heures.'],
  },
  late: {
    veteran: [
      'Plus {rounds.que}. J’ai eu des rhumes plus longs.',
      'La nuit tire à sa fin. Attrapez-{x:le|la} pendant que je sens encore mes pieds.',
    ],
    rookie: [
      'Plus {rounds.que} ! Et moi qui ai dit à maman que c’était dans la poche !',
      '{x:S’il|Si elle} nous échappe, on dit que c’est la faute du brouillard. D’accord ?',
    ],
    stickler: [
      'Plus {rounds.que}. J’ai entamé les deux versions du rapport.',
      'Le temps presse. Je viens de traverser hors des clous. Je ne souhaite pas en parler.',
    ],
    theorist: [
      'Plus {rounds.que}. C’était prévu. Le plan consiste désormais à courir.',
      'C’est maintenant ou jamais. Pour être honnête, c’est jamais depuis un moment.',
    ],
    hungry: [
      'Plus {rounds.que}, et je n’ai même plus faim. Il faudrait prévenir quelqu’un.',
      'Quand ce sera fini, je mange les pièces à conviction.',
    ],
    fugitive: [
      'Plus {rounds.que}. J’ai commencé ma valise.',
      'Bientôt l’aube. Je vous offrirais bien le petit déjeuner, mais vous viendriez avec des menottes.',
      'Allons, ne faites pas cette tête. Vous aurez pris l’air.',
    ],
  },
  idle: {
    veteran: [
      'J’ai des chaussures plus vieilles que {x}.',
      'À la personne qui respire sur ce canal : bravo. Continuez.',
      'Trente ans de maison, et le thé est toujours beige.',
      'Mes pieds ont demandé la préretraite. J’ai contresigné.',
      'Ce clic ? Quelqu’un s’appuie sur le bouton.',
    ],
    rookie: [
      'J’ai crié « on ne bouge plus » à une statue. Elle a été parfaite.',
      'C’est grave si le plan était à l’envers ? Simple question. Depuis le début ?',
      'J’ai sifflé sans faire exprès. Pardon, tout le monde. Pardon, le cheval.',
      'La loupe, on l’a tout de suite ou c’est après le premier mois ?',
      'On a le droit de courir à quelle vitesse en service ?',
    ],
    stickler: [
      'Pour rappel, « ohé » n’est pas un indicatif réglementaire.',
      'Je me suis {me:verbalisé|verbalisée} pour stationnement prolongé. Il faut être juste.',
      'Quelqu’un a rendu cette radio toute collante. Je vais relever les empreintes.',
      'Qui fait cliqueter ce stylo ? Je vous trouverai avant {x:lui|elle}.',
      'Un pli comme ça et on perd tout un quartier.',
    ],
    theorist: [
      'Je sais comment {il} fait. Il me manque juste le milieu.',
      'Tout le monde est suspect. Surtout ce pigeon. C’est la deuxième fois qu’on se croise.',
      'Les coïncidences n’existent pas. C’est drôle, j’allais justement le dire.',
      'J’ai suivi mon instinct. Maintenant, on est perdus tous les deux.',
      'Les points reliés dessinent un canard.',
    ],
    hungry: [
      'Ça sent l’oignon, ou c’est juste de l’espoir ?',
      'Moi, j’ai signé pour une filature. J’avais compris « friture ».',
      'Rapport de surveillance : une friterie, fermée. Moral des troupes : fermé aussi.',
      'Quelqu’un mange des chips sur ce canal, et je veux un nom.',
      'Le grésillement, c’était mon paquet de chips. Pardon.',
    ],
  },
};

const classic: RadioScript = {
  taxi: {
    veteran: [
      'Un taxi. J’espère qu’il est tombé sur un bavard. Ça lui apprendra.',
      'Un taxi noir dans la nuit noire. On cherche donc quelque chose de sombre.',
    ],
    rookie: [
      'Il a pris un taxi ! Je peux dire « suivez cette voiture » ? Je me suis {me:entraîné|entraînée} !',
      'Un taxi ! J’en arrête un autre ou je cours pour le spectacle ?',
    ],
    stickler: ['Taxi. J’espère qu’il garde ses reçus. Moi, je les garde.'],
    theorist: ['Taxi. Le chauffeur sait quelque chose. Ils savent toujours. Et ils racontent, sur des kilomètres.'],
    hungry: ['Un taxi ? Avec ma paye, ça fait entrée, plat et dessert.'],
  },
  bus: {
    veteran: [
      'Bus de nuit. Cherchez un homme qui regrette ses choix.',
      'Inutile de courir après le bus. On le retrouve au feu.',
    ],
    rookie: ['Il est dans le bus ! En haut, tout devant, je parie ! Moi, c’est là que je serais.'],
    stickler: ['Il a pris le bus. J’ose espérer qu’il a dit bonjour au chauffeur.'],
    theorist: ['Le bus. On attend un indice toute la nuit, et quand il passe, il est « sans voyageurs ».'],
    hungry: ['Un bus. À l’étage, il y a toujours quelqu’un avec des frites. Toujours.'],
  },
  underground: {
    veteran: [
      'Il est dans le métro. Mon parapluie aussi, depuis 1987. Ouvrez l’œil.',
      'Le métro, un soir de travaux. Cet homme n’a peur de rien.',
    ],
    rookie: ['Le métro ! Attention à la marche, c’est pour moi ou c’est pour lui ? Les deux ? Les deux.'],
    stickler: ['Métro. S’il est resté planté à gauche dans l’escalator, ajoutez-le au dossier.'],
    theorist: [
      'Il agit en sous-sol. Je le dis depuis des semaines, mais là, c’est au sens propre.',
      'Si je plie le plan du métro juste ici, on le tient.',
    ],
    hungry: ['Le métro. De l’air tiède et le kebab d’un inconnu. Je suis presque {me:jaloux|jalouse}.'],
  },
  secret: {
    theorist: ['Ticket secret. Ça pourrait être un bateau. Ce n’est jamais un bateau. Donc, c’est un bateau.'],
    stickler: ['Ticket secret. Non composté. J’aurai deux mots à dire au contrôleur.'],
  },
  idle: {
    veteran: ['Le brouillard arrive. Tant mieux. Ça me va au teint.'],
    stickler: ['L’horloge de ma rue retarde de quatre minutes. J’en ai informé Big Ben.'],
  },
};

const harryPotter: RadioScript = {
  taxi: {
    veteran: ['Elle a transplané. Un grand crac, et plus personne. Vigilance constante ! Et des bouchons d’oreilles.'],
    rookie: ['Elle a transplané ! La dernière fois que j’ai essayé, j’ai laissé un sourcil dans le Kent.'],
    stickler: ['Destination, détermination, décision. Je lui en accorde deux sur trois.'],
    theorist: [
      'Elle a transplané. Ma cicatrice l’a senti. Ou alors j’ai dormi dessus.',
      'Ce craquement, c’était elle ou mes lunettes ?',
    ],
    hungry: ['Transplaner le ventre vide ? Complètement dingue. Mais respect.'],
  },
  bus: {
    veteran: ['Elle a pris le Magicobus ? Alors elle a assez souffert pour ce soir.'],
    rookie: ['Le Magicobus ! Je suis déjà tombée à tous les étages de ce bus !'],
    stickler: ['Le Magicobus n’a pas de ceintures. Les coussins ne comptent pas.'],
    theorist: ['Le Magicobus. Personne ne l’a vue monter. À bord, plus personne n’est en état de voir.'],
    hungry: [
      'Magicobus. Le thé est en supplément. On en boit la moitié, on porte le reste.',
      'Vite, avant que le bus ne transforme mon déjeuner en soupe.',
    ],
  },
  underground: {
    veteran: ['Réseau de Cheminette. Vérifiez toutes les cheminées. Puis derrière vous.'],
    rookie: ['La Cheminette ! J’atterris toujours dans la mauvaise cuisine. Ils ont fini par me mettre un couvert.'],
    stickler: [
      'En Cheminette, il faut articuler. Ce qui élimine la plupart d’entre vous.',
      'Une cheminée propre en ce moment, c’est très suspect.',
    ],
    theorist: ['Suivez la suie. C’est toujours la suie. Sauf quand c’est juste une cheminée.'],
    hungry: ['La Cheminette. Un mot de travers et on rate le dîner. J’en fais des cauchemars.'],
  },
  secret: {
    rookie: ['Si elle est invisible, qui dit que je ne l’ai pas déjà attrapée ?'],
    theorist: ['Une cape d’invisibilité, je la reconnaîtrais entre mille. C’est d’ailleurs son défaut.'],
    hungry: ['Invisible ? Jetez de la farine partout. J’en ai. Ne demandez pas pourquoi.'],
  },
  double: {
    veteran: ['Un Retourneur de temps. Elle a bougé deux fois, et c’est moi qui ai vieilli.'],
    stickler: ['Un Retourneur de temps. Quand j’en avais un, je prenais des cours en plus.'],
  },
  idle: {
    veteran: ['Un œil sur la rue, un œil sur les toits. C’est un don. C’est surtout une migraine.'],
    rookie: ['Mes cheveux ont encore viré au rose. Ils font ça quand je passe inaperçue.'],
    hungry: ['Si quelqu’un voit une araignée, je n’ai jamais été là.'],
  },
};

const barbie: RadioScript = {
  taxi: {
    veteran: [
      'Le Cabriolet rose. C’est moi qui lui ai appris à se garer. On ne me remercie jamais.',
      'Cherchez la voiture qui a une plus belle manucure que moi.',
    ],
    rookie: ['Le Cabriolet rose ! Suivez ces paillettes !'],
    stickler: ['Cabriolet rose. J’espère qu’elle a mis son clignotant. Avec panache, mais qu’elle l’a mis.'],
    theorist: ['Un Cabriolet rose. Ou alors, c’est ce que le rose veut nous faire croire.'],
    hungry: ['Rouler décapoté par ce temps ? Pensez au pique-nique.'],
  },
  bus: {
    veteran: ['Un Camping-star. De mon temps, on avait une tente. Et elle prenait l’eau.'],
    rookie: ['Le Camping-star ! Eux, ils ont des lits superposés ! Nous, on a des courants d’air !'],
    stickler: ['Le Camping-star. J’aimerais beaucoup voir son autorisation de stationnement.'],
    theorist: [
      'Qui s’évade en camping-car ? Quelqu’un qui a tout prévu. Ça fait froid dans le dos.',
      'Et si le camping-car était un sac à main sur roues ?',
    ],
    hungry: ['Le Camping-star a un frigo. Je répète : un frigo. À toutes les unités.'],
  },
  underground: {
    veteran: ['Elle a pris le Toboglam. Mes hanches en ont fait une affaire personnelle.'],
    rookie: [
      'Le Toboglam ! Je peux faire du toboggan ? Pour l’enquête ?',
      'Je vois les éclaboussures d’ici ! Gardez-moi une serviette !',
    ],
    stickler: ['Une personne à la fois sur le Toboglam, les pieds devant. C’est affiché.'],
    theorist: ['Tout le monde demande où va le toboggan. Personne ne demande qui a construit l’échelle.'],
    hungry: ['Jamais de toboggan juste après le déjeuner. Encore faudrait-il un déjeuner.'],
  },
  secret: {
    veteran: ['Encore un déguisement. Elle a eu plus de métiers que moi de repas chauds.'],
    rookie: ['Elle peut être n’importe qui ! C’est toi ? Dis quelque chose que toi seule dirais !'],
    theorist: ['Un déguisement. On cherche donc quelqu’un qui ne lui ressemble pas. Ça fait du monde.'],
  },
  double: {
    rookie: ['Un sprint glamour ! En talons ! Je n’arrive même pas à lui en vouloir !'],
    stickler: ['Deux déplacements et un changement de tenue. J’admire, et je verbalise.'],
  },
  idle: {
    theorist: ['Je n’ai pas besoin d’une théorie pour exister. Mais j’en ai plusieurs.'],
    hungry: ['Dans la cuisine de rêve, le gâteau est en plastique. On ne m’avait pas prévenue.'],
  },
};

/** The Hunger Games world has presenters instead, in live-show.ts, and Toronto a loudspeaker, in transit-show.ts. */
const themed: Record<ThemeName, RadioScript> = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': {},
  toronto: {},
};

const shows: Wording['radio']['shows'] = { 'hunger-games': show, toronto: transit };

const places: Wording['radio']['places'] = {
  [REGENTS_PARK]: ['Regent’s Park. Le zoo confirme que personne ne manque, pingouins compris.'],
  [MARYLEBONE]: ['Marylebone. Je sais l’écrire ou je sais le dire. Pas les deux.'],
  [BAKER_STREET]: ['Baker Street. Neuf personnes m’ont déjà expliqué comment elles s’y prendraient.'],
  [CAMDEN_MARKET]: ['Camden Market. J’ai un long manteau et une radio, et ici, c’est moi la personne normale.'],
  [KINGS_CROSS]: ['King’s Cross. Quelqu’un a foncé dans un mur avec un chariot. Apparemment, c’est ma faute.'],
  [HYDE_PARK]: ['Hyde Park. Un homme hurle, debout sur une caisse. Ce n’est pas le nôtre, mais j’ai pris des notes.'],
  [OXFORD_CIRCUS]: ['Oxford Circus. Pas de lions, pas de trapèze. J’exige un remboursement.'],
  [CHINATOWN]: ['Chinatown. Mon biscuit dit « regarde derrière toi ». C’est un canard laqué.'],
  [PICCADILLY_CIRCUS]: ['Piccadilly Circus. Assez de néons pour lire un mandat, si quelqu’un en avait apporté un.'],
  [TRAFALGAR_SQUARE]: ['Trafalgar Square. Nelson voit tout et ne dit rien. Je flaire le coup de Trafalgar.'],
  [COVENT_GARDEN]: ['Covent Garden. Un mime a tout vu. Il refuse de parler.'],
  [LEICESTER_SQUARE]: ['Leicester Square. On a sorti le tapis rouge. Ne leur dites pas que ce n’est que moi.'],
  [BUCKINGHAM_PALACE]: ['Buckingham. J’ai demandé au garde s’il avait vu quelque chose. Il n’a pas dit non.'],
  [MILE_END]: ['Mile End. Un mile, qu’ils disent. J’ai mesuré. On nous ment.'],
  [WESTMINSTER]: ['Westminster. Des individus louches partout. Aucun n’est à nous.'],
  [TOWER_BRIDGE]: ['Tower Bridge. S’il se lève pendant que je suis dessus, je compte des heures sup.'],
  [TOWER_HILL]: ['Tower Hill. Les corbeaux me regardent comme si je leur devais de l’argent.'],
  [ST_PAULS]: ['Saint-Paul. J’ai chuchoté « il y a quelqu’un ? » dans la galerie. On m’a fait « chut ».'],
  [BANK]: ['Bank. Ici, tout est fermé à clé. Ça repose.'],
  [LIVERPOOL_STREET]: ['Liverpool Street. Ce n’est pas du tout à Liverpool. J’ai porté plainte.'],
  [WATERLOO]: ['Waterloo, morne plaine. Un petit monsieur en bicorne me conseille de faire demi-tour.'],
  [BOND_STREET]: ['Bond Street. Je n’ai pas les moyens de rester debout ici.'],
  [HOLBORN]: ['Holborn. Il y a un L dans le nom. Il est sous couverture.'],
};

const speech = { lang: 'fr-FR', prefer: /thomas|paul|henri|claude|male/i, avoid: /female/i };

const loudspeaker: Wording['radio']['loudspeaker'] = {
  lang: /^fr-(CA|FR)$/,
  prefer: /amélie|audrey|aurélie|denise|hortense|julie|female/i,
  avoid: /compact/i,
};

export const radio: Wording['radio'] = { temperament, shared, themed, places, shows, words, speech, loudspeaker };

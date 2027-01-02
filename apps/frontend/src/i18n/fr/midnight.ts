import type { Wording } from '../wording';
export const midnight: Wording['midnight'] = {
  campaign: 'Campagne',
  title: 'Le complot de minuit',
  chapter: 'Chapitre',
  objective: 'Objectif',
  evidence: 'Indice',
  start: 'Lancer la mission',
  replay: 'Rejouer ce chapitre',
  next: 'Chapitre suivant',
  retry: 'Réessayer',
  solved: 'Affaire classée',
  secured: 'Indice obtenu',
  failed: 'Mission échouée',
  exceeded: 'Limite de tickets dépassée',
  late: 'Délai dépassé',
  back: 'Retour au menu',
  locked: 'Verrouillé',
  rewards: 'Récompenses',
  undercover: 'En infiltration',
  pin1: 'Le réverbère',
  pin1Goal: 'Terminez le chapitre 2 du Complot de minuit.',
  pin2: 'La ronde de nuit',
  pin2Goal: 'Terminez le chapitre 5 du Complot de minuit.',
  open: 'Ouvrir la garde-robe',
  detective: 'Votre brigade doit arrêter Mr. X.',
  escape: 'Échappez-vous dans le rôle de Mr. X.',
  coat: {
    name: 'L’horloger',
    line: 'Un manteau bleu nuit et une montre qui ne sonne jamais minuit.',
    how: 'Terminez Le complot de minuit.',
  },
  chapters: [
    {
      name: 'Le dernier courrier',
      brief:
        'Un contrôleur descend du train d’Édimbourg avec une mallette vide. L’enveloppe volée contient les rondes de demain. Retrouvez le coursier avant la vente.',
      limit: '',
      clue: 'Un reçu déchiré. Le numéro de la consigne 13 est entouré en rouge.',
    },
    {
      name: 'La treizième clé',
      brief:
        'Un téléphone sonne dans la consigne. « Voss surveille tous les quais. » Prenez l’appel en haut et restez en surface.',
      limit: 'Ne prenez pas le métro.',
      clue: 'Une clé en laiton gravée au nom d’un cinéma de Piccadilly.',
    },
    {
      name: 'Un visage en lumière',
      brief:
        'La clé ouvre la cabine de projection. Sur la pellicule, l’inspecteur Voss copie le plan des rondes. Ses hommes fouillent les bus de nuit.',
      limit: 'Utilisez au plus deux tickets de bus.',
      clue: 'Un bout de pellicule. Sur la dernière image, Voss tend un manteau à votre sosie.',
    },
    {
      name: 'Dans la peau d’un autre',
      brief:
        'Enfilez le manteau du sosie. Seule votre agente de liaison connaît votre mission. Détournez la brigade pendant qu’elle évacue le projectionniste de Waterloo.',
      limit: 'N’utilisez pas de coup double.',
      clue: 'La déposition du projectionniste. Voss veut vider la Banque à minuit.',
    },
    {
      name: 'Le coffre silencieux',
      brief:
        'De retour dans la brigade, vous entendez un tic-tac dans le coffre. Un serrurier emporte la seconde moitié du minuteur. Arrêtez-le à temps.',
      limit: 'Attrapez-le au plus tard au tour 18.',
      clue: 'Un cadran sans aiguilles. Les fils mènent au standard de la police.',
    },
    {
      name: 'Silence radio',
      brief:
        'Voss écoute le standard. Reprenez votre couverture et sortez l’enregistrement de la Tour. Chaque ticket secret compromet un contact.',
      limit: 'Utilisez au plus un ticket secret, ferry compris.',
      clue: 'Un cylindre de cire. Votre voix envoie toutes les patrouilles à Westminster.',
    },
    {
      name: 'Fausse alerte',
      brief:
        'La voix est un montage. Voss envoie un leurre au Parlement pendant le chargement de l’or. Vos chauffeurs de taxi disparaissent un à un.',
      limit: 'Utilisez au plus cinq tickets de taxi.',
      clue: 'Un manifeste de cargaison. Une péniche quitte Tower Bridge au dernier coup de minuit.',
    },
    {
      name: 'Minuit moins une',
      brief:
        'Le pont se lève. Voss a l’or et un faux ordre signé de votre nom. Capturez-le vivant avant que la péniche ne s’éloigne.',
      limit: '',
      clue: 'Des aveux signés. Minuit sonne et l’or regagne le coffre. À l’aube, le contrôleur retrouve sa mallette.',
    },
  ],
};

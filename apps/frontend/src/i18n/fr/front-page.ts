import type { ThemeName } from '../../core/theme-registry';
import type { FrontPageCopy, FrontPageFacts } from '../en/front-page';
import { capital } from '../grammar';
import type { Wording } from '../wording';
import { allOf, onDate, rounds, stops, stopsInFigures } from './numbers';
import { called, fugitiveGender } from './people';
import { placeOf } from './places';
import { secretTickets } from './tickets';

const MASTHEADS: Record<ThemeName, { masthead: string; strapline: string }> = {
  classic: { masthead: 'Le Petit Réverbère', strapline: 'Édition de la nuit · Un penny' },
  'harry-potter': { masthead: 'Le Hibou de Minuit', strapline: 'Livré par hibou · Deux Noises' },
  barbie: { masthead: 'Rose-Matin', strapline: 'Édition à paillettes · Offert contre un sourire' },
  'hunger-games': { masthead: 'Le Courrier du Capitole', strapline: 'Lecture obligatoire · Un tessera' },
  toronto: { masthead: 'Le Retard Quotidien', strapline: 'Les nouvelles d’hier, sous peu · Deux dollars' },
};

const YARD = {
  force: 'Scotland Yard',
  humiliated: 'Camouflet pour Scotland Yard, semé',
  town: 'la capitale',
  appeal:
    'La police invite le public à signaler toute personne en long manteau qui aurait l’air anormalement contente.',
};
const RACCOON_BRIGADE: typeof YARD = {
  force: 'la Brigade du raton laveur',
  humiliated: 'Camouflet pour la ville, semée',
  town: 'la ville',
  appeal: 'Les habitants sont priés de verrouiller leur poubelle verte, et de vérifier qui tient la clé.',
};

const KM_PER_MILE = 1.609344;
const distance = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function write(story: FrontPageFacts): FrontPageCopy {
  const { fugitive, alias, ending, closeCall, duel } = story;
  const who = fugitive.name;
  const { force, humiliated, town, appeal } = fugitive.theme === 'toronto' ? RACCOON_BRIGADE : YARD;
  const byline = alias ? `${who}, ${alias.name} pour les intimes,` : who;
  const she = fugitiveGender(fugitive.theme) === 'f';
  const e = she ? 'e' : '';
  const place = placeOf(story.stop);
  const { where } = place;
  const whereabouts = story.near ? `${where}, à deux pas ${placeOf(story.near).de}` : where;
  const covered = distance.format(story.miles * KM_PER_MILE);
  const chase = `au terme d’une poursuite de ${covered}\u00a0km à travers ${town}`;
  const closest = closeCall
    ? `C’est au tour ${closeCall.round} que tout a failli basculer : ${called(closeCall.hunter).le} n’était plus qu’à ${stops(closeCall.gap)}, près ${placeOf(closeCall.stop).de}.`
    : 'Pas un détective ne s’est approché assez près pour voir la couleur du manteau.';
  const page = {
    ...MASTHEADS[fugitive.theme],
    facts: [
      { label: 'Tours de cavale', value: String(story.rounds) },
      { label: 'Kilomètres parcourus', value: covered },
      { label: 'Au plus près', value: closeCall ? stopsInFigures(closeCall.gap) : 'Pas assez' },
      { label: secretTickets(fugitive.theme), value: String(story.secretTickets) },
    ],
  };

  if (ending.kind === 'cornered') {
    const [last, ...others] = ending.wall.map(called);
    const alone = others.length === 0;
    return {
      ...page,
      headline: `${who} fait${e} comme un rat !`,
      standfirst:
        duel ??
        `${allOf([last.opening, ...others.map(({ le }) => le)])} ${alone ? 'bloque' : 'bloquent'} toutes les issues ${place.de}`,
      photoCaption: `Terminus pour ${who}, ${where}.`,
      article: [
        `${byline} a été cerné${e} hier soir ${where}, ${chase}.`,
        alone
          ? `${last.opening} barrait la seule issue. Son secret ? « J’ai attendu. »`
          : `${last.opening} a bouché la dernière issue. « On n’a même pas eu à courir », se félicite l’équipe.`,
        closest,
      ],
    };
  }

  if (ending.kind === 'caught') {
    const { opening } = called(ending.captor);
    return {
      ...page,
      headline: `Pincé${e} ! ${who} cueilli${e} ${where}`,
      standfirst: duel ?? `${opening} signe l’arrestation après ${rounds(story.rounds)} de poursuite`,
      photoCaption: `Dernière photo ${where}, quelques secondes avant les menottes.`,
      article: [
        `${byline} a été arrêté${e} hier soir ${whereabouts}, ${chase}.`,
        `${opening} a couru les derniers mètres en solitaire. Sa méthode ? « J’ai suivi les tickets. »`,
        closest,
      ],
    };
  }

  return {
    ...page,
    headline: `${who} s’évapore ${where} !`,
    standfirst: duel ?? `${humiliated} en ${rounds(story.rounds)}`,
    photoCaption: `Dernière apparition connue, ${where}.`,
    article: [
      `${byline} s’est volatilisé${e} hier soir ${whereabouts}, après avoir baladé ${force} sur ${covered}\u00a0km à travers ${town}.`,
      closest,
      appeal,
    ],
  };
}

export const frontPage: Wording['frontPage'] = {
  write,
  date: (date) => capital(onDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })),
  mapCaption: 'L’itinéraire, reconstitué à grand-peine par les détectives.',
};

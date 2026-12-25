import type { Wording } from '../wording';

/** The server deals them out by place in the list, so each answers the English one on its line. */
export const taunts: Wording['taunts'] = {
  classic: [
    'Charmant café. Vous m’avez raté de peu.',
    'Goûtez donc les scones.',
    'Vous brûlez. Ou pas.',
    'J’ai attendu. C’était long.',
    'Vous devriez vraiment marcher plus vite.',
  ],
  'harry-potter': [
    'Trop lents, petits Aurors.',
    'J’étais là. Pouf !',
    'Votre hibou s’est perdu ?',
    'M’attraper, moi ? Avec cette baguette ?',
    'Joli coin pour un duel. Vous l’avez manqué.',
  ],
  barbie: [
    'La fête vient de finir. Dommage !',
    'Trop fabuleuse pour être attrapée.',
    'J’adore vos chaussures. Dommage qu’elles soient lentes.',
    'Partie faire du shopping. Ne m’attendez pas !',
    'Bisous depuis la voie rapide.',
  ],
  'hunger-games': [
    'Le sort ne vous a jamais été favorable.',
    'Je vous ai laissé une rose. Respirez-la donc.',
    'Tic, tac. Mauvais quartier de l’horloge.',
    'Si près du but. Je fais tirer le canon ?',
    'Un président n’est jamais en retard. Vous, si.',
  ],
  toronto: [
    'Raté. Le prochain passe dans 40 minutes.',
    'J’ai mangé les preuves. Et la poubelle.',
    'Votre retard est important pour nous.',
    'Vous avez pris le tram, vous. Ça se voit.',
    'Pardon ! Enfin, non. Mais pardon.',
  ],
};

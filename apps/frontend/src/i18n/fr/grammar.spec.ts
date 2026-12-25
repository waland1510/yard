import { de, que } from './grammar';

describe('elision in French', () => {
  it.each([
    'Orfèvre',
    'Émile',
    'Óscar',
    'Œuf Mayo',
    'Yves',
    'Hermione',
    'Hélène',
    'Hugo',
    'Hadrien',
    'Hippolyte',
    'Honoré',
  ])('de_before %s_elides', (name) => {
    expect(de(name)).toBe(`d’${name}`);
    expect(que(name)).toBe(`qu’${name}`);
  });

  it.each(['Perle', 'Yann', 'Yéléna', 'Harry', 'Hugh', 'Hassan', 'Holborn', '🦊'])(
    'de_before %s_staysWhole',
    (name) => {
      expect(de(name)).toBe(`de ${name}`);
      expect(que(name)).toBe(`que ${name}`);
    }
  );
});

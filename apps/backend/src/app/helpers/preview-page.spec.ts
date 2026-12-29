import { isPreviewPage } from './preview-page';

it.each([
  'https://yard-jywc-akmxlgdzi-waland1510s-projects.vercel.app',
  'https://yard-jywc-22okv3i65-waland1510s-projects.vercel.app',
  'https://yard-jywc-git-feature-walk-at-stops-waland1510s-projects.vercel.app',
])('previewPage_ofThisProject_isKnown %s', (origin) => {
  expect(isPreviewPage(origin)).toBe(true);
});

it.each([
  'http://yard-jywc-akmxlgdzi-waland1510s-projects.vercel.app',
  'https://yard-jywc-akmxlgdzi-somebody-else.vercel.app',
  'https://lernwerk-akmxlgdzi-waland1510s-projects.vercel.app',
  'https://yard-jywc-akmxlgdzi-waland1510s-projects.vercel.app.example.com',
  'https://example.com/yard-jywc-akmxlgdzi-waland1510s-projects.vercel.app',
  'https://yard-jywc-a.example.com-waland1510s-projects.vercel.app',
])('previewPage_ofAnybodyElse_isNotKnown %s', (origin) => {
  expect(isPreviewPage(origin)).toBe(false);
});

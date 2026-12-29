const PREVIEW_PAGE = /^https:\/\/yard-jywc-[a-z0-9-]+-waland1510s-projects\.vercel\.app$/;

export function isPreviewPage(origin: string): boolean {
  return PREVIEW_PAGE.test(origin);
}

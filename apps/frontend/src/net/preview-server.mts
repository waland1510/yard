/** Render gives the server of pull request 31 the live server's address with `-pr-31` added. */
export function previewServer(env: Readonly<Record<string, string | undefined>>): Record<string, string> {
  const pullRequest = env.VERCEL_GIT_PULL_REQUEST_ID;
  if (env.VERCEL_ENV !== 'preview' || !pullRequest) return {};
  const addresses: Record<string, string> = {};
  for (const name of ['VITE_API_URL', 'VITE_WS_URL']) {
    const live = env[name];
    if (live) addresses[name] = live.replace('.onrender.com', `-pr-${pullRequest}.onrender.com`);
  }
  return addresses;
}

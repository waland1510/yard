import { previewServer } from './preview-server.mts';

const LIVE = { VITE_API_URL: 'https://yard-1.onrender.com', VITE_WS_URL: 'https://yard-1.onrender.com/ws' };

it('previewServer_forAPullRequest_isThatPullRequestsServer', () => {
  expect(previewServer({ ...LIVE, VERCEL_ENV: 'preview', VERCEL_GIT_PULL_REQUEST_ID: '31' })).toEqual({
    VITE_API_URL: 'https://yard-1-pr-31.onrender.com',
    VITE_WS_URL: 'https://yard-1-pr-31.onrender.com/ws',
  });
});

it.each([
  { VERCEL_ENV: 'production', VERCEL_GIT_PULL_REQUEST_ID: '31' },
  { VERCEL_ENV: 'preview', VERCEL_GIT_PULL_REQUEST_ID: '' },
  {},
])('previewServer_forAnyOtherBuild_leavesTheAddressesAlone %o', (build) => {
  expect(previewServer({ ...LIVE, ...build })).toEqual({});
});

it('previewServer_withoutAddresses_addsNone', () => {
  expect(previewServer({ VERCEL_ENV: 'preview', VERCEL_GIT_PULL_REQUEST_ID: '31' })).toEqual({});
});

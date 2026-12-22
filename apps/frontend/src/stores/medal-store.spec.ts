import { useMedalStore } from './medal-store';

describe('medalStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useMedalStore.setState({ won: [] });
  });

  it('medalStore_award_remembersEachMedalOnce', () => {
    useMedalStore.getState().award(['gotcha']);
    useMedalStore.getState().award(['gotcha', 'quick-work']);
    expect(useMedalStore.getState().won).toEqual(['gotcha', 'quick-work']);
    expect(JSON.parse(window.localStorage.getItem('yard-medals') ?? '')).toEqual(['gotcha', 'quick-work']);
  });

  it('medalStore_award_keepsMedalsWonInAnotherTab', () => {
    window.localStorage.setItem('yard-medals', '["ghost"]');
    useMedalStore.getState().award(['gotcha']);
    expect(useMedalStore.getState().won).toEqual(['ghost', 'gotcha']);
  });
});

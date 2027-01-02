import { fireEvent, render, screen, within } from '@testing-library/react';
import { useCareerStore } from '../stores/career-store';
import { useMedalStore } from '../stores/medal-store';
import { useRunnerStore } from '../stores/runner-store';
import { MedalCabinet } from './medal-cabinet';

const openFile = () => {
  render(<MedalCabinet />);
  fireEvent.click(screen.getByRole('button', { name: 'Your file' }));
};

describe('MedalCabinet', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    useRunnerStore.setState({ lastUsername: 'Val' });
    useMedalStore.setState({ won: ['gotcha', 'ghost'] });
    useCareerStore.setState({ games: [], pin: null });
  });

  it('medalCabinet_forANewPlayer_showsBothFirstRanksAndTheSavedMedals', () => {
    openFile();
    expect(within(screen.getByRole('region', { name: 'As a detective' })).getByText('Constable')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'As the fugitive' })).getByText('Pickpocket')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /^Medals: 2 of/ })).toBeTruthy();
  });

  it('medalCabinet_whenSelectingAWorld_filtersRecordsAndKeepsTheSharedRank', () => {
    useCareerStore.setState({
      games: [
        { channel: 'a', theme: 'classic', side: 'detective', won: true, rounds: 5, points: 100 },
        { channel: 'b', theme: 'toronto', side: 'detective', won: true, rounds: 8, points: 70 },
      ],
    });
    openFile();
    fireEvent.click(screen.getByRole('button', { name: 'Toronto' }));
    expect(screen.queryByText('5 rounds')).toBeNull();
    expect(screen.getByText('8 rounds')).toBeTruthy();
    expect(screen.getByText('170 points')).toBeTruthy();
    fireEvent.click(screen.getByText('Ranks & rewards'));
    expect(screen.getAllByText('3,500 points')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /Achievements/ }));
    expect(screen.getByRole('progressbar', { name: 'World traveller' }).getAttribute('value')).toBe('2');
    fireEvent.click(screen.getByRole('button', { name: 'Wear pin · Toronto' }));
    expect(useCareerStore.getState().pin).toBe('toronto');
    fireEvent.click(screen.getByRole('button', { name: 'Remove pin · Toronto' }));
    expect(useCareerStore.getState().pin).toBeNull();
  });

  it('medalCabinet_afterSomeGames_showsRanksAndStatistics', () => {
    useCareerStore.setState({
      games: [
        { channel: 'a', side: 'detective', won: true, rounds: 6, points: 160 },
        { channel: 'b', side: 'fugitive', won: true, rounds: 24, points: 120 },
        { channel: 'c', side: 'fugitive', won: false, rounds: 11, points: 31 },
      ],
    });
    openFile();
    expect(screen.getByText('Detective Sergeant')).toBeTruthy();
    expect(screen.getByText('Cat Burglar')).toBeTruthy();
    expect(screen.getByText('6 rounds')).toBeTruthy();
    expect(screen.getByText('24 rounds')).toBeTruthy();
  });
});

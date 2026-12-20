import {
  Box,
  Button,
  Flex,
  VStack,
  Heading,
  Divider,
  useDisclosure,
  useToast,
  Text,
} from '@chakra-ui/react';
import type { RoleType } from '@yard/shared-utils';
import { useEffect, useState } from 'react';
import { FiArrowLeft, FiArrowRight } from 'react-icons/fi';
import { useNavigate, useParams } from 'react-router-dom';
import { getGameByChannel, updatePlayer } from '../../api';
import { useGameStore } from '../../stores/use-game-store';
import { useRunnerStore } from '../../stores/use-runner-store';
import useWebSocket from '../use-websocket';
import { Board } from './board';
import { Header } from './header';
import { LeftDrawer } from './left-drawer';
import { Panel } from './panel';
import { RightDrawer } from './right-drawer';
import { Setup } from '../setup';
import { useTranslation } from 'react-i18next';
import { TurnBanner } from './turn-banner';
import { VictoryOverlay } from './victory-overlay';
import { characterImageFor } from '../../utils/resolve-character';

export const Game = () => {
  const navigate = useNavigate();
  const { id: channel } = useParams<{ id: string }>();
  const { sendMessage } = useWebSocket(channel);
  const toast = useToast();
  const username = localStorage.getItem('username');
  const { players, setChannel, currentTurn, status, theme } = useGameStore();
  const { currentRole, setCurrentRole, batchUpdate } = useRunnerStore();
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs once on mount
  useEffect(() => {
    const abortController = new AbortController();
    let isSubscribed = true;
    const checkGame = async () => {
      if (!channel) return;

      try {
        const game = await getGameByChannel(channel, abortController.signal);

        if (!isSubscribed) return;

        if (!game || game.status === 'finished') {
          localStorage.removeItem('channel');
          toast({
            title: t('startNewGame'),
            description: t('gameFinished'),
            status: 'success',
            duration: 9000,
            isClosable: true,
          });
          navigate('/');
          return;
        }

        if (game) {
          setLoading(false);
          localStorage.setItem('channel', channel);
          setChannel(channel);
          useGameStore.setState(game);
          const currentPlayer = game.players.find(
            (p) => p.username === username
          );
          if (currentPlayer) {
            setCurrentRole(currentPlayer.role);
            sendMessage('joinGame', {
              channel,
              username,
              role: currentPlayer.role,
            });
          } else {
            navigate(`/join/${channel}`);
          }
        }
        if (!username) {
          navigate(`/join/${channel}`);
        }
      } catch (error) {
        if (!isSubscribed) return;
        if (error instanceof Error && error.name === 'AbortError') return;

        console.error('Game check error:', error);
        toast({
          title: t('error'),
          description: t('notFound'),
          status: 'error',
          duration: 9000,
          isClosable: true,
        });
        navigate('/');
      }
    };

    checkGame();
    return () => {
      isSubscribed = false;
      abortController.abort();
    };
  }, []);

  const {
    isOpen: isLeftOpen,
    onOpen: onLeftOpen,
    onClose: onLeftClose,
  } = useDisclosure();
  const {
    isOpen: isRightOpen,
    onOpen: onRightOpen,
    onClose: onRightClose,
  } = useDisclosure();

  const onRoleChange = (role: RoleType) => {
    if (role === 'culprit' || currentRole === 'culprit') return;
    const currentPlayer = players.find((p) => p.role === role);
    batchUpdate({
      currentRole: role,
      currentPosition: currentPlayer?.position,
    });
    if (currentPlayer) {
      updatePlayer(currentPlayer.id, { username: username as string });
    }
    sendMessage('updateGameState', role);
    sendMessage('impersonate', { role, username });
  };

  if (loading) return <Setup renderSteps={false} />;

  return (
    <Flex height="100vh" bg="#1a202c" color="white">
      <LeftDrawer
        isLeftOpen={isLeftOpen}
        onLeftClose={onLeftClose}
        onRoleChange={onRoleChange}
      />

      <VStack maxW={150} bg="#8CC690" p={4} spacing={4} align="center">
        <Button onClick={onLeftOpen} leftIcon={<FiArrowLeft />}>
          {t('players')}
        </Button>
        <img
          className="w-20"
          src="/images/catch.png"
          alt="player"
          onClick={() => navigate('/')}
        />
        <Divider />
        <Panel />
      </VStack>

      <Flex flex="1" align="center" direction="column">
        <Board />
      </Flex>

      <VStack maxW={150} bg="#8CC690" p={4} spacing={4} align="center">
        <Button onClick={onRightOpen} rightIcon={<FiArrowRight />}>
          {t('moves')}
        </Button>
        <Heading size="md" color="gray.900">
          {status === 'finished'
            ? t('winner')
            : currentRole === currentTurn
            ? t('yourTurn')
            : t('nextTurn')}
        </Heading>
        <Box
          display="flex"
          flexDirection="column"
          justifyContent="center"
          alignItems="center"
          cursor={
            currentRole !== 'culprit' &&
            currentTurn !== 'culprit' &&
            currentRole !== currentTurn
              ? 'pointer'
              : 'not-allowed'
          }
          onClick={() => onRoleChange(currentTurn)}
        >
          <img
            className="w-10 h-12 object-contain"
            src={characterImageFor(
              currentTurn,
              theme,
              players.find((p) => p.role === currentTurn)?.characterImage
            )}
            alt="player"
          />
          {currentRole !== 'culprit' &&
            currentTurn !== 'culprit' &&
            currentRole !== currentTurn && (
              <Text fontSize="sm" color="teal.600" textAlign="center">
                {t('impersonate')}
              </Text>
            )}
          <Box fontSize="2xl" mt={2}>
            <span role="img" aria-label="dice">
              🎲
            </span>
          </Box>
        </Box>
        <Divider />
        <Header />
      </VStack>

      <RightDrawer isRightOpen={isRightOpen} onRightClose={onRightClose} />
      <TurnBanner />
      <VictoryOverlay />
    </Flex>
  );
};

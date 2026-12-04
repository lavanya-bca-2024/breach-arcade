/**
 * ArcadeCanvas — HTML5 Canvas game renderer with GameLoop integration.
 */

import { useEffect, useRef, useState } from 'react';
import { GameLoop } from '../game/GameLoop.js';
import { HackerBot, deriveStats } from '../game/entities/HackerBot.js';
import { SoundManager } from '../game/audio/SoundManager.js';
import { useAnalysis } from '../hooks/useAnalysis.js';

export function ArcadeCanvas() {
  const { state } = useAnalysis();
  const canvasRef = useRef(null);
  const gameLoopRef = useRef(null);
  const soundManagerRef = useRef(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [gameState, setGameState] = useState(null);

  // Initialize game when analysis is done
  useEffect(() => {
    if (state.status !== 'done') return;
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Create HackerBots from PII clues
    const bots = spawnBotsFromClues(state.piiClues, canvas.width, canvas.height);

    // Initialize SoundManager if not exists
    if (!soundManagerRef.current) {
      soundManagerRef.current = new SoundManager();
    }

    // Initialize GameLoop
    gameLoopRef.current = new GameLoop({
      canvas,
      ctx,
      bots,
      soundManager: soundManagerRef.current,
    });

    // Initial draw
    gameLoopRef.current._draw(performance.now());

    // Poll game state for HUD
    const interval = setInterval(() => {
      if (gameLoopRef.current) {
        setGameState(gameLoopRef.current.getState());
      }
    }, 100);

    return () => {
      clearInterval(interval);
      if (gameLoopRef.current) {
        gameLoopRef.current.stop();
      }
    };
  }, [state.status, state.piiClues]);

  const handlePlay = () => {
    if (gameLoopRef.current) {
      gameLoopRef.current.start();
    }
  };

  const handlePause = () => {
    if (gameLoopRef.current) {
      gameLoopRef.current.pause();
    }
  };

  const handleReplay = () => {
    if (gameLoopRef.current && canvasRef.current) {
      const bots = spawnBotsFromClues(
        state.piiClues,
        canvasRef.current.width,
        canvasRef.current.height
      );
      gameLoopRef.current.reset(bots);
    }
  };

  const toggleSound = () => {
    if (soundManagerRef.current) {
      if (soundEnabled) {
        soundManagerRef.current.disable();
        setSoundEnabled(false);
      } else {
        soundManagerRef.current.enable();
        setSoundEnabled(true);
      }
    }
  };

  if (state.status !== 'done') return null;

  return (
    <div className="bg-arcade-bg border border-arcade-cyan p-6 rounded-lg shadow-lg">
      <h2 className="text-xl font-mono text-arcade-cyan mb-4">
        🎮 Shield Defense Arcade
      </h2>
      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        aria-label="Shield defense arcade game canvas"
        className="w-full border border-gray-700 rounded mb-4"
      />
      <div className="flex gap-3">
        <button
          onClick={handlePlay}
          className="px-4 py-2 bg-arcade-emerald text-arcade-bg font-mono font-bold rounded hover:opacity-80 transition"
        >
          Play
        </button>
        <button
          onClick={handlePause}
          className="px-4 py-2 bg-yellow-500 text-arcade-bg font-mono font-bold rounded hover:opacity-80 transition"
        >
          Pause
        </button>
        <button
          onClick={handleReplay}
          className="px-4 py-2 bg-arcade-cyan text-arcade-bg font-mono font-bold rounded hover:opacity-80 transition"
        >
          Replay
        </button>
        <button
          onClick={toggleSound}
          className={`px-4 py-2 font-mono font-bold rounded transition ${
            soundEnabled
              ? 'bg-arcade-crimson text-white'
              : 'bg-gray-700 text-gray-400'
          }`}
        >
          {soundEnabled ? '🔊 Sound On' : '🔇 Sound Off'}
        </button>
      </div>
      {gameState && (
        <div className="mt-4 font-mono text-sm space-y-3">
          {/* Live telemetry strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-400">
            <span>
              WAVE{' '}
              <span className="text-arcade-cyan font-bold">{gameState.wave}</span>
            </span>
            <span>
              BOTS{' '}
              <span className="text-arcade-crimson font-bold">
                {gameState.botsRemaining}
              </span>
            </span>
            <span>
              SHIELD{' '}
              <span
                className="font-bold"
                style={{
                  color:
                    Math.max(0, Math.round(gameState.shieldIntegrity)) > 50
                      ? '#00ff88'
                      : Math.max(0, Math.round(gameState.shieldIntegrity)) > 20
                      ? '#f59e0b'
                      : '#ff2d55',
                }}
              >
                {Math.max(0, Math.round(gameState.shieldIntegrity))}%
              </span>
            </span>
            <span>
              {String(Math.floor(gameState.elapsedSeconds / 60)).padStart(2, '0')}:
              {String(gameState.elapsedSeconds % 60).padStart(2, '0')}
            </span>
          </div>

          {/* Wave-end status banners */}
          {gameState.state === 'breach' && (
            <span className="wave-banner-breach">💀 BREACHED</span>
          )}
          {gameState.state === 'paused' &&
            gameState.botsRemaining === 0 &&
            gameState.shieldIntegrity > 0 && (
              <span className="wave-banner-held">🛡 SHIELD HELD</span>
            )}
        </div>
      )}
    </div>
  );
}

/**
 * Spawn HackerBots from PII clues at canvas perimeter.
 */
function spawnBotsFromClues(piiClues, canvasWidth, canvasHeight) {
  const bots = [];
  const perimeter = [
    ...Array.from({ length: 10 }, (_, i) => ({ x: (canvasWidth / 10) * i, y: 0 })),
    ...Array.from({ length: 10 }, (_, i) => ({ x: canvasWidth, y: (canvasHeight / 10) * i })),
    ...Array.from({ length: 10 }, (_, i) => ({ x: (canvasWidth / 10) * (10 - i), y: canvasHeight })),
    ...Array.from({ length: 10 }, (_, i) => ({ x: 0, y: (canvasHeight / 10) * (10 - i) })),
  ];

  piiClues.forEach((clue, i) => {
    const pos = perimeter[i % perimeter.length];
    const { speed, fireInterval } = deriveStats(clue);
    const bot = new HackerBot(
      `bot_${i}`,
      clue,
      pos.x,
      pos.y,
      speed,
      10, // hp
      fireInterval
    );
    bots.push(bot);
  });

  return bots;
}

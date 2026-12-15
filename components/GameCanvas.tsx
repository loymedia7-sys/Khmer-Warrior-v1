'use client';

import React, { useEffect, useRef } from 'react';
import { KhmerGameEngine } from '@/lib/game/engine';
import { GlobalGameConfig, HudSnapshot, PlayerProgressData, RunSummary } from '@/lib/game/types';

interface GameCanvasProps {
  initialMissionId: number;
  progress: PlayerProgressData;
  config: GlobalGameConfig;
  engineRef: React.MutableRefObject<KhmerGameEngine | null>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunFinished: (summary: RunSummary) => void;
  onTogglePause: () => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  initialMissionId,
  progress,
  config,
  engineRef,
  onHudUpdate,
  onRunFinished,
  onTogglePause,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const callbacksRef = useRef({ onHudUpdate, onRunFinished, onTogglePause });
  const initialDataRef = useRef({ initialMissionId, progress, config });

  useEffect(() => {
    callbacksRef.current = { onHudUpdate, onRunFinished, onTogglePause };
  }, [onHudUpdate, onRunFinished, onTogglePause]);

  // Mount canvas engine ONCE so HUD state updates never tear down or reset gameplay
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { initialMissionId: mId, progress: initProg, config: initCfg } = initialDataRef.current;

    const engine = new KhmerGameEngine(canvas, mId, initProg, initCfg, {
      onHudUpdate: (hud) => callbacksRef.current.onHudUpdate(hud),
      onRunFinished: (summary) => callbacksRef.current.onRunFinished(summary),
      onTogglePause: () => callbacksRef.current.onTogglePause(),
    });
    engineRef.current = engine;
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [engineRef]);

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-[#080f0c]">
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        tabIndex={0}
        className="h-full w-full object-contain outline-none touch-none"
      />
    </div>
  );
};

import React, { useState, useCallback } from 'react';
import SimulationCanvas from './components/SimulationCanvas';
import StatsChart from './components/StatsChart';
import { Play, Pause, RotateCcw } from 'lucide-react';

export default function App() {
  const [initialTemp, setInitialTemp] = useState(20);
  const [speed, setSpeed] = useState(1);
  const [resetCount, setResetCount] = useState(0);
  const [stats, setStats] = useState<{ time: number; metalKE: number; iceKE: number }[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [metalOffset, setMetalOffset] = useState(0);

  const handleReset = () => {
    setResetCount(c => c + 1);
    setStats([]);
    setMetalOffset(0);
  };

  const handleStatsUpdate = useCallback((newStat: { time: number; metalKE: number; iceKE: number }) => {
    setStats(prev => {
      const updated = [...prev, newStat];
      if (updated.length > 100) return updated.slice(updated.length - 100);
      return updated;
    });
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-6 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="border-b border-zinc-800 pb-4">
          <h1 className="text-3xl font-semibold tracking-tight">Thermal Conduction Simulation</h1>
          <p className="text-zinc-400 mt-2">Observe heat transfer from the metal bar (left) to the ice block (right) at a molecular level.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden shadow-xl">
              <SimulationCanvas
                key={resetCount}
                initialTemp={initialTemp}
                speed={speed}
                isPaused={isPaused}
                metalOffset={metalOffset}
                onStatsUpdate={handleStatsUpdate}
              />
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 shadow-xl">
              <h2 className="text-lg font-medium mb-4">Controls</h2>

              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <label className="text-sm text-zinc-400">Metal Position</label>
                    <span className="text-sm font-mono">{metalOffset > 0 ? '+' : ''}{metalOffset}</span>
                  </div>
                  <input
                    type="range"
                    min="-100"
                    max="100"
                    value={metalOffset}
                    onChange={(e) => setMetalOffset(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                  <div className="flex justify-between text-xs text-zinc-500 px-1">
                    <span>Separate</span>
                    <span>Push In</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <label className="text-sm text-zinc-400">Initial Metal Temp</label>
                    <span className="text-sm font-mono">{initialTemp}</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="40"
                    value={initialTemp}
                    onChange={(e) => setInitialTemp(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <label className="text-sm text-zinc-400">Simulation Speed</label>
                    <span className="text-sm font-mono">{speed}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="3"
                    step="0.1"
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setIsPaused(!isPaused)}
                    className="flex-1 flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white py-2 px-4 rounded-xl transition-colors"
                  >
                    {isPaused ? <Play size={18} /> : <Pause size={18} />}
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-2 px-4 rounded-xl transition-colors"
                  >
                    <RotateCcw size={18} />
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 shadow-xl">
              <h2 className="text-lg font-medium mb-4">Average Kinetic Energy</h2>
              <div className="h-48">
                <StatsChart data={stats} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

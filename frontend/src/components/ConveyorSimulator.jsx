import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, AlertTriangle, ShieldCheck, Activity, Bell, Zap, Sliders, CheckCircle2 } from 'lucide-react';
import { inspectImage } from '../services/api';
import { playDefectAlarm, playPassSound } from '../utils/audioAlert';

export default function ConveyorSimulator({ 
  category, 
  samples, 
  soundEnabled, 
  onInspectDone 
}) {
  const [isRunning, setIsRunning] = useState(false);
  const [speedMs, setSpeedMs] = useState(1200); // 1.2s default
  const [autoStopOnDefect, setAutoStopOnDefect] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentInspection, setCurrentInspection] = useState(null);
  const [inspectionLog, setInspectionLog] = useState([]);
  const [flashingAlarm, setFlashingAlarm] = useState(false);

  const [tally, setTally] = useState({ total: 0, passed: 0, rejected: 0 });

  const timerRef = useRef(null);

  const runConveyorStep = async () => {
    if (!samples || samples.length === 0) return;

    const sample = samples[currentIndex % samples.length];
    setCurrentIndex(prev => prev + 1);

    try {
      const res = await inspectImage({
        category: category,
        threshold: 0.5,
        samplePath: sample.id
      });

      setCurrentInspection(res);
      if (onInspectDone) onInspectDone(res);

      const isDefect = res.is_defect;

      // Update Tally Counters
      setTally(prev => ({
        total: prev.total + 1,
        passed: isDefect ? prev.passed : prev.passed + 1,
        rejected: isDefect ? prev.rejected + 1 : prev.rejected
      }));

      // Audio & Visual Factory Alarms
      if (isDefect) {
        if (soundEnabled) playDefectAlarm();
        setFlashingAlarm(true);
        setTimeout(() => setFlashingAlarm(false), 1800);

        if (autoStopOnDefect) {
          setIsRunning(false);
        }
      } else {
        if (soundEnabled) playPassSound();
      }

      // Add to Log History (Keep last 25)
      const logEntry = {
        id: Date.now() + Math.random(),
        timestamp: new Date().toLocaleTimeString(),
        filename: sample.filename,
        defect_type: sample.defect_type,
        score: res.anomaly_score,
        is_defect: isDefect,
        latency: res.latency_ms,
        coverage: res.defect_area_pct
      };

      setInspectionLog(prev => [logEntry, ...prev.slice(0, 24)]);
    } catch (err) {
      console.error("Conveyor stream error:", err);
    }
  };

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(runConveyorStep, speedMs);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, currentIndex, speedMs, category, samples]);

  const resetTally = () => {
    setTally({ total: 0, passed: 0, rejected: 0 });
    setInspectionLog([]);
    setCurrentIndex(0);
    setCurrentInspection(null);
  };

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      
      {/* Factory Safety Flashing Alert Banner */}
      {flashingAlarm && (
        <div className="w-full bg-rose-600 text-white p-3 rounded-xl mb-4 font-bold text-center flex items-center justify-center space-x-3 glow-rose animate-bounce">
          <AlertTriangle className="w-6 h-6 text-yellow-300 shrink-0" />
          <span className="text-sm tracking-wide">FACTORY SAFETY ALARM: LINE DEFECT DETECTED! REJECTING ITEM.</span>
          <Bell className="w-6 h-6 text-yellow-300 shrink-0" />
        </div>
      )}

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h2 className="text-base font-bold text-slate-100">
              Line-Side Assembly Conveyor Simulator
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time automated factory inspection line for <strong className="text-cyan-300 capitalize">{category}</strong>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg ${
              isRunning
                ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-500/20'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-500/20'
            }`}
          >
            {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isRunning ? 'Pause Line' : 'Start Conveyor'}</span>
          </button>

          <button
            onClick={resetTally}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            title="Reset Counters"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Speed Selector */}
          <div className="flex items-center space-x-2 bg-slate-900 p-2 rounded-xl border border-slate-800 text-xs">
            <span className="text-slate-400 text-[11px]">Speed:</span>
            <select
              value={speedMs}
              onChange={(e) => setSpeedMs(Number(e.target.value))}
              className="bg-slate-950 text-cyan-300 border border-slate-700 rounded px-2 py-1 focus:outline-none"
            >
              <option value={600}>Fast (600ms)</option>
              <option value={1200}>Normal (1.2s)</option>
              <option value={2500}>Slow (2.5s)</option>
            </select>
          </div>

          {/* Auto-Stop Toggle */}
          <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
            <input
              type="checkbox"
              checked={autoStopOnDefect}
              onChange={(e) => setAutoStopOnDefect(e.target.checked)}
              className="accent-rose-500 rounded"
            />
            <span>Auto-Stop on Defect</span>
          </label>
        </div>
      </div>

      {/* Animated Conveyor Belt View */}
      <div className="relative mb-6">
        <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center justify-between">
          <span>Continuous Line Inspection Stream</span>
          <span className="text-cyan-400 font-mono text-[11px]">
            Inspecting Item #{currentIndex} / {samples.length}
          </span>
        </div>

        <div className={`w-full h-32 rounded-2xl border-2 border-slate-800 relative overflow-hidden flex items-center justify-around ${isRunning ? 'conveyor-belt' : 'conveyor-belt conveyor-belt-paused'}`}>
          {currentInspection ? (
            <div className="flex items-center space-x-6 z-10 bg-slate-950/80 backdrop-blur-md p-3 rounded-2xl border border-slate-800 shadow-2xl">
              <div className="w-20 h-20 rounded-xl bg-slate-900 border border-slate-700 overflow-hidden shrink-0">
                <img
                  src={`data:image/jpeg;base64,${currentInspection.images_b64.annotated || currentInspection.images_b64.original}`}
                  alt="Item on Belt"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  {currentInspection.is_defect ? (
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-rose-950 text-rose-300 border border-rose-800 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-rose-400" /> REJECTED (DEFECT)
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-extrabold bg-emerald-950 text-emerald-300 border border-emerald-800 flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" /> PASSED (QUALITY ASSURED)
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-200 mt-1">
                  Anomaly Score: <span className="font-mono text-cyan-300">{currentInspection.anomaly_score.toFixed(4)}</span>
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Latency: {currentInspection.latency_ms} ms | Defect Coverage: {currentInspection.defect_area_pct}%
                </p>
              </div>
            </div>
          ) : (
            <div className="text-slate-500 text-xs italic">
              Conveyor belt is idle. Click 'Start Conveyor' to launch active inspection stream.
            </div>
          )}
        </div>
      </div>

      {/* KPI Tally Cards & Live Inspection Log */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Tally Cards */}
        <div className="flex flex-col gap-3">
          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
            <span className="text-xs text-slate-400">Total Inspected</span>
            <span className="text-xl font-bold text-slate-100">{tally.total}</span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
            <span className="text-xs text-emerald-400 font-medium">Quality Assured (Pass)</span>
            <span className="text-xl font-bold text-emerald-400">{tally.passed}</span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
            <span className="text-xs text-rose-400 font-medium">Defects Rejected</span>
            <span className="text-xl font-bold text-rose-400">{tally.rejected}</span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex justify-between items-center">
            <span className="text-xs text-cyan-400 font-medium">Defect Rate %</span>
            <span className="text-xl font-bold text-cyan-400">
              {tally.total > 0 ? ((tally.rejected / tally.total) * 100).toFixed(1) : '0.0'}%
            </span>
          </div>
        </div>

        {/* Live Inspection History Log Table */}
        <div className="lg:col-span-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
          <h3 className="text-xs font-semibold text-slate-300 mb-3 flex items-center justify-between">
            <span>Conveyor Stream History Log</span>
            <span className="text-[10px] text-slate-500">Showing last {inspectionLog.length} items</span>
          </h3>

          <div className="overflow-x-auto max-h-52 overflow-y-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900 text-slate-400 text-[11px]">
                <tr>
                  <th className="p-2.5">Time</th>
                  <th className="p-2.5">Filename</th>
                  <th className="p-2.5">Type</th>
                  <th className="p-2.5">Score</th>
                  <th className="p-2.5">Coverage</th>
                  <th className="p-2.5">Decision</th>
                  <th className="p-2.5">Latency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {inspectionLog.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-4 text-center text-slate-500 italic">
                      No conveyor inspection records yet. Start conveyor stream to view real-time log.
                    </td>
                  </tr>
                ) : (
                  inspectionLog.map(item => (
                    <tr key={item.id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="p-2.5 font-mono text-[11px] text-slate-400">{item.timestamp}</td>
                      <td className="p-2.5 font-medium text-slate-200">{item.filename}</td>
                      <td className="p-2.5 capitalize text-slate-400">{item.defect_type.replace('_', ' ')}</td>
                      <td className="p-2.5 font-mono text-cyan-300">{item.score.toFixed(4)}</td>
                      <td className="p-2.5 font-mono text-rose-300">{item.coverage}%</td>
                      <td className="p-2.5">
                        {item.is_defect ? (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-950 text-rose-300 border border-rose-800">
                            REJECTED
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                            PASSED
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 text-slate-400">{item.latency} ms</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}

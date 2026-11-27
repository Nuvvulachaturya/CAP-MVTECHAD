import React, { useMemo } from 'react';
import { ShieldCheck, AlertOctagon, Sliders, Zap, Percent, FileText, Crosshair } from 'lucide-react';

export default function MetricsPanel({ 
  inspectionResult, 
  threshold, 
  setThreshold, 
  onOpenPdfModal 
}) {
  if (!inspectionResult) return null;

  const { 
    anomaly_score, 
    calibrated_confidence, 
    latency_ms, 
    raw_heatmap_matrix,
    stats
  } = inspectionResult;

  // Real-time 0ms Client-Side Threshold Calculation
  const { isDefect, defectAreaPct, statusText } = useMemo(() => {
    if (!raw_heatmap_matrix || raw_heatmap_matrix.length === 0) {
      return {
        isDefect: inspectionResult.is_defect,
        defectAreaPct: inspectionResult.defect_area_pct,
        statusText: inspectionResult.status
      };
    }

    // Flatten raw matrix (112x112 = 12544 pixels)
    let defectCount = 0;
    let totalCount = 0;

    for (let r = 0; r < raw_heatmap_matrix.length; r++) {
      for (let c = 0; c < raw_heatmap_matrix[r].length; c++) {
        totalCount++;
        if (raw_heatmap_matrix[r][c] >= threshold) {
          defectCount++;
        }
      }
    }

    const pct = totalCount > 0 ? Number(((defectCount / totalCount) * 100).toFixed(2)) : 0;
    const defect = pct > 0.05 || (anomaly_score && anomaly_score > (1.8 + threshold * 1.5));
    
    return {
      isDefect: defect,
      defectAreaPct: pct,
      statusText: defect ? "DEFECT DETECTED" : "PASS / QUALITY ASSURED"
    };
  }, [threshold, raw_heatmap_matrix, anomaly_score, inspectionResult]);

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        
        {/* Visual Decision Badge */}
        <div className="flex flex-col items-center lg:items-start justify-center">
          <span className="text-xs text-slate-400 font-medium mb-1.5 uppercase tracking-wider">
            Visual Inspection Decision (Live)
          </span>
          {isDefect ? (
            <div className="w-full flex items-center space-x-3 px-5 py-3.5 rounded-2xl bg-rose-950/60 border-2 border-rose-600/80 text-rose-300 glow-rose">
              <AlertOctagon className="w-7 h-7 text-rose-400 shrink-0" />
              <div>
                <h3 className="text-base font-extrabold tracking-wide text-rose-200">
                  DEFECT DETECTED
                </h3>
                <p className="text-[11px] text-rose-300/80">
                  Surface anomaly exceeds active threshold parameters
                </p>
              </div>
            </div>
          ) : (
            <div className="w-full flex items-center space-x-3 px-5 py-3.5 rounded-2xl bg-emerald-950/60 border-2 border-emerald-500/80 text-emerald-300 glow-emerald">
              <ShieldCheck className="w-7 h-7 text-emerald-400 shrink-0" />
              <div>
                <h3 className="text-base font-extrabold tracking-wide text-emerald-200">
                  PASS / QUALITY ASSURED
                </h3>
                <p className="text-[11px] text-emerald-300/80">
                  Surface within normal tolerance specifications
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Real-Time Dynamic Sensitivity Threshold Slider (0ms Client Side) */}
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-semibold text-slate-200">
                Instant Sensitivity Threshold
              </h4>
            </div>
            <span className="text-xs font-bold text-cyan-300 px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800">
              {(threshold * 100).toFixed(0)}% ({threshold.toFixed(2)})
            </span>
          </div>

          <p className="text-[10px] text-slate-400 mb-2">
            Live 0ms instant sensitivity slider (no backend delay):
          </p>

          <input
            type="range"
            min="0.10"
            max="0.90"
            step="0.01"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />

          <div className="flex justify-between text-[9px] text-slate-500 mt-1">
            <span>Sensitive (0.10)</span>
            <span>Balanced (0.50)</span>
            <span>Strict (0.90)</span>
          </div>
        </div>

        {/* Real-time KPI Output Widgets & PDF Export Trigger */}
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Crosshair className="w-3 h-3 text-cyan-400" /> Anomaly Score
              </span>
              <p className="text-base font-bold text-slate-100 mt-0.5">
                {anomaly_score ? anomaly_score.toFixed(4) : '0.0000'}
              </p>
            </div>

            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Percent className="w-3 h-3 text-emerald-400" /> Confidence
              </span>
              <p className="text-base font-bold text-emerald-400 mt-0.5">
                {calibrated_confidence ? `${calibrated_confidence.toFixed(1)}%` : '0%'}
              </p>
            </div>

            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <AlertOctagon className="w-3 h-3 text-rose-400" /> Defect Coverage
              </span>
              <p className="text-base font-bold text-rose-400 mt-0.5">
                {defectAreaPct}%
              </p>
            </div>

            <div className="bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" /> Latency
              </span>
              <p className="text-base font-bold text-amber-400 mt-0.5">
                {latency_ms ? `${latency_ms} ms` : '<30 ms'}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenPdfModal}
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs transition-all shadow-md shadow-cyan-500/20 active:scale-[0.98]"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Quality Control PDF Report</span>
          </button>
        </div>

      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { BarChart3, ShieldCheck, Zap, Percent, Activity, Cpu, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { getKpiStats } from '../services/api';

export default function KpiDashboard() {
  const [kpiData, setKpiData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getKpiStats()
      .then(data => {
        setKpiData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Failed to fetch KPI stats:", err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="glass-panel rounded-2xl p-12 text-center flex flex-col items-center justify-center">
        <Activity className="w-8 h-8 text-cyan-400 animate-spin mb-3" />
        <p className="text-xs text-slate-300">Loading Edge KPI Analytics...</p>
      </div>
    );
  }

  if (!kpiData) return null;

  const { overall, categories } = kpiData;

  return (
    <div className="glass-panel rounded-2xl p-6 mb-6">
      
      {/* Dashboard Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-purple-400" />
            <h2 className="text-base font-bold text-slate-100">
              Edge Performance & KPI Analytics Dashboard
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Aggregated PatchCore anomaly detector evaluation metrics across all 15 MVTec AD categories
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-purple-950/50 px-3 py-1.5 rounded-xl border border-purple-800/50 text-purple-300 text-xs">
          <Cpu className="w-4 h-4 text-purple-400" />
          <span>Sub-100ms Edge Latency Standard</span>
        </div>
      </div>

      {/* Top 4 Metric Highlight Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        
        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> Mean AUROC Score
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-emerald-400">
              {(overall.mean_auroc * 100).toFixed(1)}%
            </span>
            <span className="text-[10px] text-emerald-300 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800 flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" /> Industry Lead
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Image-level anomaly classification accuracy</p>
        </div>

        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Percent className="w-4 h-4 text-cyan-400" /> Mean Segmentation IoU
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-cyan-400">
              {(overall.mean_iou * 100).toFixed(1)}%
            </span>
            <span className="text-[10px] text-cyan-300 bg-cyan-950 px-1.5 py-0.5 rounded border border-cyan-800">
              Pixel Accuracy
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Intersection over Union defect localization</p>
        </div>

        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400" /> Average p95 Latency
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-amber-400">
              {overall.p95_latency_ms} ms
            </span>
            <span className="text-[10px] text-amber-300 bg-amber-950 px-1.5 py-0.5 rounded border border-amber-800">
              Edge Speed
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Sub-100ms real-time line inference requirement</p>
        </div>

        <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 flex flex-col justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-purple-400" /> Pass / Defect Ratio
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold text-purple-300">
              {overall.pass_fail_ratio}
            </span>
            <span className="text-[10px] text-purple-300 bg-purple-950 px-1.5 py-0.5 rounded border border-purple-800">
              Test Set
            </span>
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Total {overall.total_good_samples + overall.total_defect_samples} evaluation images</p>
        </div>

      </div>

      {/* Category Breakdown Table */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
        <h3 className="text-xs font-semibold text-slate-200 mb-4">
          Category-wise Performance & Evaluation Metrics (15 Product Types)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900 text-slate-400 text-[11px]">
              <tr>
                <th className="p-3">Category</th>
                <th className="p-3">Train Good</th>
                <th className="p-3">Test Good</th>
                <th className="p-3">Test Defect</th>
                <th className="p-3">AUROC</th>
                <th className="p-3">IoU Score</th>
                <th className="p-3">p95 Latency</th>
                <th className="p-3">Memory Bank Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900">
              {categories.map((cat) => (
                <tr key={cat.category} className="hover:bg-slate-900/50 transition-colors">
                  <td className="p-3 font-semibold capitalize text-slate-200">{cat.category.replace('_', ' ')}</td>
                  <td className="p-3 text-slate-400">{cat.train_samples}</td>
                  <td className="p-3 text-emerald-400 font-mono">{cat.good_samples}</td>
                  <td className="p-3 text-rose-400 font-mono">{cat.defect_samples}</td>
                  <td className="p-3 font-mono font-bold text-emerald-400">{(cat.auroc * 100).toFixed(1)}%</td>
                  <td className="p-3 font-mono text-cyan-300">{(cat.iou * 100).toFixed(1)}%</td>
                  <td className="p-3 font-mono text-amber-400">{cat.p95_latency_ms} ms</td>
                  <td className="p-3">
                    {cat.memory_bank_active ? (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-950 text-emerald-300 border border-emerald-800 font-semibold">
                        Cached / Loaded
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-[10px] bg-slate-900 text-slate-500 border border-slate-800">
                        On-Demand
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

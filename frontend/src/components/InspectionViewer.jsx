import React, { useState } from 'react';
import { Eye, Layers, CheckSquare, Maximize2, Sparkles, Sliders } from 'lucide-react';

export default function InspectionViewer({ inspectionResult, opacity, setOpacity }) {
  const [activeViewMode, setActiveViewMode] = useState('triple'); // 'triple', 'original', 'heatmap', 'groundtruth'

  if (!inspectionResult) {
    return (
      <div className="glass-panel rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[380px]">
        <div className="w-16 h-16 rounded-2xl bg-cyan-950/40 border border-cyan-800/40 flex items-center justify-center mb-4">
          <Eye className="w-8 h-8 text-cyan-400 animate-pulse" />
        </div>
        <h3 className="text-base font-semibold text-slate-200">No Image Loaded</h3>
        <p className="text-xs text-slate-400 max-w-sm mt-1">
          Select a sample image from the dataset or upload a custom image above to begin AI defect detection.
        </p>
      </div>
    );
  }

  const { images_b64, bounding_boxes, iou_score, dice_score, category, status } = inspectionResult;

  const originalSrc = `data:image/jpeg;base64,${images_b64.annotated || images_b64.original}`;
  const heatmapSrc = `data:image/jpeg;base64,${images_b64.heatmap}`;
  const overlaySrc = `data:image/jpeg;base64,${images_b64.overlay}`;
  const rawOriginalSrc = `data:image/jpeg;base64,${images_b64.original}`;
  const maskSrc = `data:image/png;base64,${images_b64.binary_mask}`;
  const gtSrc = images_b64.ground_truth ? `data:image/jpeg;base64,${images_b64.ground_truth}` : null;

  return (
    <div className="glass-panel rounded-2xl p-5 mb-6">
      {/* Top Bar with View Mode Toggles and Opacity Slider */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-200 tracking-wide">
            Dual/Triple-View Inspector
          </h2>
          {bounding_boxes && bounding_boxes.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-950 text-rose-300 border border-rose-800">
              {bounding_boxes.length} defect zones detected
            </span>
          )}
        </div>

        {/* View Mode Pills */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveViewMode('triple')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                activeViewMode === 'triple' ? 'bg-cyan-900/70 text-cyan-300 border border-cyan-700/50' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Triple View
            </button>
            <button
              onClick={() => setActiveViewMode('original')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                activeViewMode === 'original' ? 'bg-cyan-900/70 text-cyan-300 border border-cyan-700/50' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Annotated
            </button>
            <button
              onClick={() => setActiveViewMode('heatmap')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                activeViewMode === 'heatmap' ? 'bg-cyan-900/70 text-cyan-300 border border-cyan-700/50' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Heatmap
            </button>
            {gtSrc && (
              <button
                onClick={() => setActiveViewMode('groundtruth')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                  activeViewMode === 'groundtruth' ? 'bg-cyan-900/70 text-cyan-300 border border-cyan-700/50' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Ground Truth
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dynamic Opacity Slider for Heatmap Overlay */}
      <div className="flex items-center space-x-4 bg-slate-900/50 p-3 rounded-xl border border-slate-800/60 mb-4">
        <Sliders className="w-4 h-4 text-cyan-400" />
        <span className="text-xs text-slate-300 font-medium whitespace-nowrap">
          Interactive Heatmap Opacity: <strong className="text-cyan-400">{opacity}%</strong>
        </span>
        <input
          type="range"
          min="0"
          max="100"
          value={opacity}
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />
      </div>

      {/* Views Layout Grid */}
      {activeViewMode === 'triple' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* View 1: Original + Bounding Boxes */}
          <div className="relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden scanline-container group">
            <div className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-[10px] font-semibold text-slate-200 border border-slate-700">
              View 1: Defect Bounding Boxes
            </div>
            <img
              src={originalSrc}
              alt="Annotated Inspection"
              className="w-full h-72 object-contain bg-slate-950 p-2 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </div>

          {/* View 2: Interactive Heatmap Overlay */}
          <div className="relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden group">
            <div className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-[10px] font-semibold text-cyan-300 border border-cyan-800">
              View 2: PatchCore Anomaly Heatmap ({opacity}%)
            </div>
            <div className="relative w-full h-72 bg-slate-950 flex items-center justify-center p-2">
              <img
                src={rawOriginalSrc}
                alt="Base"
                className="absolute inset-0 w-full h-full object-contain p-2"
              />
              <img
                src={heatmapSrc}
                alt="Heatmap Overlay"
                style={{ opacity: opacity / 100 }}
                className="absolute inset-0 w-full h-full object-contain p-2 transition-opacity duration-150 mix-blend-screen"
              />
            </div>
          </div>

          {/* View 3: Ground Truth or Binary Mask */}
          <div className="relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden group">
            <div className="absolute top-2 left-2 z-10 px-2.5 py-1 rounded-lg bg-slate-900/80 backdrop-blur-md text-[10px] font-semibold text-emerald-300 border border-emerald-800 flex items-center gap-1">
              <span>View 3: {gtSrc ? 'Ground Truth Comparison' : 'Defect Mask'}</span>
              {iou_score !== null && (
                <span className="ml-1 text-cyan-400 bg-slate-950/90 px-1.5 py-0.5 rounded border border-cyan-800">
                  IoU: {iou_score}
                </span>
              )}
            </div>
            <img
              src={gtSrc || maskSrc}
              alt="Ground Truth or Binary Mask"
              className="w-full h-72 object-contain bg-slate-950 p-2 transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </div>
        </div>
      ) : (
        /* Single Focused View */
        <div className="relative rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden max-w-2xl mx-auto scanline-container">
          <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md text-xs font-semibold text-cyan-300 border border-cyan-800">
            Focused View: <span className="uppercase text-white">{activeViewMode}</span>
          </div>
          <img
            src={
              activeViewMode === 'original'
                ? originalSrc
                : activeViewMode === 'heatmap'
                ? overlaySrc
                : gtSrc || maskSrc
            }
            alt="Focused Inspection View"
            className="w-full h-[400px] object-contain p-4 bg-slate-950"
          />
        </div>
      )}
    </div>
  );
}

import React from 'react';
import { Box, CheckCircle2, RefreshCw, Layers } from 'lucide-react';

export default function CategorySelector({ categories, activeCategory, onSelectCategory, loading }) {
  return (
    <div className="glass-panel rounded-2xl p-4 mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-200 tracking-wide">
            Select Product Category ({categories.length} MVTec AD Items)
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Selected: <strong className="text-cyan-300 capitalize">{activeCategory}</strong>
        </span>
      </div>

      {/* Grid of 15 categories */}
      <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-15 gap-2">
        {categories.map((cat) => {
          const isSelected = cat.category === activeCategory;
          return (
            <button
              key={cat.category}
              onClick={() => onSelectCategory(cat.category)}
              disabled={loading}
              className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-gradient-to-b from-cyan-950/80 to-slate-900 border-cyan-500/80 text-cyan-300 shadow-md shadow-cyan-500/20 scale-[1.03]'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200 hover:bg-slate-850'
              }`}
            >
              <div className="relative mb-1">
                <Box className={`w-5 h-5 ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
                {cat.memory_bank_loaded && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400" title="Memory Bank Active" />
                )}
              </div>
              <span className="capitalize truncate w-full text-center text-[11px] leading-tight font-semibold">
                {cat.category.replace('_', ' ')}
              </span>
              <span className="text-[9px] text-slate-500 mt-0.5">
                {cat.train_samples} normal
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { UploadCloud, Image as ImageIcon, Filter, CheckCircle2, AlertTriangle, FileCode } from 'lucide-react';

export default function ImageSourceSelector({ 
  samples, 
  selectedSample, 
  onSelectSample, 
  onFileUpload, 
  loading 
}) {
  const [filter, setFilter] = useState('all');
  const [dragOver, setDragOver] = useState(false);
  const [customFilePreview, setCustomFilePreview] = useState(null);

  const filteredSamples = samples.filter(s => {
    if (filter === 'good') return s.defect_type === 'good';
    if (filter === 'defects') return s.defect_type !== 'good';
    return true;
  });

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const previewUrl = URL.createObjectURL(file);
      setCustomFilePreview({ name: file.name, url: previewUrl });
      onFileUpload(file);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const previewUrl = URL.createObjectURL(file);
      setCustomFilePreview({ name: file.name, url: previewUrl });
      onFileUpload(file);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-4 mb-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div className="flex items-center space-x-2">
          <ImageIcon className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-200 tracking-wide">
            Inspection Image Source
          </h2>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 bg-slate-900/80 p-1 rounded-xl border border-slate-800 self-start">
          <span className="text-[10px] text-slate-500 px-2 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Filter:
          </span>
          <button
            onClick={() => setFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              filter === 'all' ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-700/50' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({samples.length})
          </button>
          <button
            onClick={() => setFilter('defects')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              filter === 'defects' ? 'bg-rose-950/70 text-rose-300 border border-rose-800/50' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Defects Only
          </button>
          <button
            onClick={() => setFilter('good')}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
              filter === 'good' ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/50' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Good (Pass)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Upload Custom Drag & Drop Box */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          className={`relative flex flex-col items-center justify-center p-4 border-2 border-dashed rounded-xl transition-all cursor-pointer text-center ${
            dragOver
              ? 'border-cyan-400 bg-cyan-950/40'
              : 'border-slate-800 bg-slate-900/40 hover:border-cyan-800 hover:bg-slate-900/70'
          }`}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            disabled={loading}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
          />

          {customFilePreview ? (
            <div className="flex flex-col items-center">
              <img src={customFilePreview.url} alt="Preview" className="w-12 h-12 object-cover rounded-lg mb-1 border border-cyan-500/50" />
              <span className="text-[10px] text-cyan-300 font-semibold truncate max-w-[120px]">
                {customFilePreview.name}
              </span>
              <span className="text-[9px] text-slate-400 mt-0.5">Click or drop to replace</span>
            </div>
          ) : (
            <>
              <UploadCloud className="w-7 h-7 text-cyan-400 mb-1.5 animate-bounce" />
              <p className="text-xs font-semibold text-slate-200">
                Upload Image File
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Drag & drop or click to browse
              </p>
            </>
          )}
        </div>

        {/* Test Dataset Samples Gallery */}
        <div className="lg:col-span-3">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Pick Sample Image from <code className="text-cyan-400">test/</code> dataset:</span>
            <span>Showing {filteredSamples.length} items</span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-9 gap-2 max-h-36 overflow-y-auto pr-1">
            {filteredSamples.map((sample) => {
              const isSelected = selectedSample?.id === sample.id && !customFilePreview;
              const isDefect = sample.is_anomaly;

              return (
                <button
                  key={sample.id}
                  onClick={() => {
                    setCustomFilePreview(null);
                    onSelectSample(sample);
                  }}
                  disabled={loading}
                  className={`group relative flex flex-col items-center p-1.5 rounded-xl border transition-all text-left ${
                    isSelected
                      ? 'bg-cyan-950/90 border-cyan-500 shadow-md shadow-cyan-500/20 scale-[1.03]'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                  }`}
                >
                  <div className="w-full h-11 rounded-lg bg-slate-950 flex items-center justify-center overflow-hidden mb-1 relative">
                    <span className="text-[9px] text-slate-500 font-mono">
                      {sample.filename.replace('.png', '')}
                    </span>
                    {isDefect ? (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" title="Defect Sample" />
                    ) : (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500" title="Normal Sample" />
                    )}
                  </div>
                  <span className="text-[9px] font-semibold truncate w-full text-center capitalize text-slate-300">
                    {sample.defect_type.replace('_', ' ')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

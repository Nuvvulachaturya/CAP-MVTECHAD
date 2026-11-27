import React, { useState } from 'react';
import { FileText, X, Download, User, MessageSquare } from 'lucide-react';
import { exportPdfReport } from '../services/api';

export default function PdfReportModal({ inspectionData, isOpen, onClose }) {
  const [operatorName, setOperatorName] = useState('Quality Inspector #402');
  const [notes, setNotes] = useState('Automated visual quality control check per manufacturing tolerance limits.');
  const [generating, setGenerating] = useState(false);

  if (!isOpen || !inspectionData) return null;

  const handleDownload = async () => {
    setGenerating(true);
    try {
      await exportPdfReport(inspectionData, operatorName, notes);
      onClose();
    } catch (err) {
      console.error("PDF download failed:", err);
      alert("Failed to generate PDF: " + err.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="glass-panel w-full max-w-lg rounded-2xl p-6 relative border border-slate-700 shadow-2xl">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-950/80 border border-cyan-800 flex items-center justify-center">
            <FileText className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">
              Generate Quality Control PDF Report
            </h3>
            <p className="text-xs text-slate-400">
              Official PDF inspection export for category <strong className="text-cyan-300 capitalize">{inspectionData.category}</strong>
            </p>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" /> Operator / Inspector Name
            </label>
            <input
              type="text"
              value={operatorName}
              onChange={(e) => setOperatorName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl glass-input text-xs"
              placeholder="e.g. John Doe - Shift B"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-cyan-400" /> Inspector Remarks & Sign-off Notes
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl glass-input text-xs resize-none"
              placeholder="Enter any additional remarks or observations..."
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            onClick={handleDownload}
            disabled={generating}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-xs font-semibold transition-all shadow-md shadow-cyan-500/20 active:scale-[0.98]"
          >
            <Download className="w-4 h-4" />
            <span>{generating ? 'Generating PDF...' : 'Download Report PDF'}</span>
          </button>
        </div>

      </div>
    </div>
  );
}

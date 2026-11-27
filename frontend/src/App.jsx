import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import CategorySelector from './components/CategorySelector';
import ImageSourceSelector from './components/ImageSourceSelector';
import InspectionViewer from './components/InspectionViewer';
import MetricsPanel from './components/MetricsPanel';
import ConveyorSimulator from './components/ConveyorSimulator';
import KpiDashboard from './components/KpiDashboard';
import PdfReportModal from './components/PdfReportModal';

import { getCategories, getSampleImages, inspectImage } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('inspector');
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('bottle');
  const [samples, setSamples] = useState([]);
  const [selectedSample, setSelectedSample] = useState(null);
  
  const [inspectionResult, setInspectionResult] = useState(null);
  const [threshold, setThreshold] = useState(0.5);
  const [opacity, setOpacity] = useState(60);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  const [loading, setLoading] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  // Fetch categories on startup
  useEffect(() => {
    getCategories()
      .then(cats => {
        setCategories(cats);
        if (cats.length > 0) {
          const defaultCat = cats.find(c => c.category === 'bottle') ? 'bottle' : cats[0].category;
          setActiveCategory(defaultCat);
        }
      })
      .catch(err => console.error("Failed to load categories:", err));
  }, []);

  // Fetch sample images when category changes
  useEffect(() => {
    if (!activeCategory) return;
    
    setLoading(true);
    getSampleImages(activeCategory)
      .then(s => {
        setSamples(s);
        if (s.length > 0) {
          // Select a defect sample first if available to showcase anomaly detection
          const defectSample = s.find(item => item.is_anomaly) || s[0];
          setSelectedSample(defectSample);
          runInspection(activeCategory, threshold, defectSample.id, null);
        } else {
          setSelectedSample(null);
          setInspectionResult(null);
          setLoading(false);
        }
      })
      .catch(err => {
        console.error("Failed to fetch samples:", err);
        setLoading(false);
      });
  }, [activeCategory]);

  const runInspection = async (cat, thresh, samplePath = null, file = null) => {
    setLoading(true);
    try {
      const res = await inspectImage({
        category: cat,
        threshold: thresh,
        samplePath: samplePath,
        file: file
      });
      setInspectionResult(res);
    } catch (err) {
      console.error("Inspection error:", err);
      alert("Failed to run inspection: " + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCategory = (cat) => {
    setActiveCategory(cat);
  };

  const handleSelectSample = (sample) => {
    setSelectedSample(sample);
    runInspection(activeCategory, threshold, sample.id, null);
  };

  const handleFileUpload = (file) => {
    setSelectedSample({ id: file.name, filename: file.name, defect_type: 'Custom Upload' });
    runInspection(activeCategory, threshold, null, file);
  };

  const handleThresholdChange = (newThresh) => {
    setThreshold(newThresh);
    if (inspectionResult) {
      // Re-run inspection with updated threshold
      const path = selectedSample?.id?.includes('/') ? selectedSample.id : null;
      runInspection(activeCategory, newThresh, path, null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      
      {/* Sticky Glassmorphic Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        soundEnabled={soundEnabled}
        setSoundEnabled={setSoundEnabled}
        activeCategory={activeCategory}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        
        {/* Category Selector Grid */}
        <CategorySelector
          categories={categories}
          activeCategory={activeCategory}
          onSelectCategory={handleSelectCategory}
          loading={loading}
        />

        {/* Tab 1: Single Image Inspector */}
        {activeTab === 'inspector' && (
          <>
            <ImageSourceSelector
              samples={samples}
              selectedSample={selectedSample}
              onSelectSample={handleSelectSample}
              onFileUpload={handleFileUpload}
              loading={loading}
            />

            <InspectionViewer
              inspectionResult={inspectionResult}
              opacity={opacity}
              setOpacity={setOpacity}
            />

            <MetricsPanel
              inspectionResult={inspectionResult}
              threshold={threshold}
              setThreshold={handleThresholdChange}
              onOpenPdfModal={() => setPdfModalOpen(true)}
            />
          </>
        )}

        {/* Tab 2: Line-Side Assembly Conveyor Simulator */}
        {activeTab === 'conveyor' && (
          <ConveyorSimulator
            category={activeCategory}
            samples={samples}
            soundEnabled={soundEnabled}
            onInspectDone={setInspectionResult}
          />
        )}

        {/* Tab 3: Edge KPI Analytics Dashboard */}
        {activeTab === 'analytics' && (
          <KpiDashboard />
        )}

      </main>

      {/* PDF Export Modal */}
      <PdfReportModal
        inspectionData={inspectionResult}
        isOpen={pdfModalOpen}
        onClose={() => setPdfModalOpen(false)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 py-4 px-6 text-center text-xs text-slate-500 glass-panel">
        <p>
          VisionGuard AI Quality Control • Built with PatchCore & FastAPI + React Tailwind • MVTec AD Dataset
        </p>
      </footer>

    </div>
  );
}

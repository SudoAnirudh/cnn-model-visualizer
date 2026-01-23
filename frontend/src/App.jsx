import React, { useState } from 'react';
import EvolutionTimeline from './components/EvolutionTimeline';
import ThreeCanvas from './components/ThreeCanvas';
import { Upload, Info, Github } from 'lucide-react';
import axios from 'axios';

function App() {
  const [selectedModel, setSelectedModel] = useState("alexnet");
  const [isProcessing, setIsProcessing] = useState(false);
  const [predictions, setPredictions] = useState(null);
  const [layerData, setLayerData] = useState([]);
  const [imagePreview, setImagePreview] = useState(null);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsProcessing(true);
    const formData = new FormData();
    formData.append('file', file);

    // Create preview
    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);

    try {
      // Assuming backend is on port 8000
      const response = await axios.post(`http://localhost:8000/api/predict/${selectedModel}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setPredictions(response.data.predictions);
      setLayerData(response.data.layers);
    } catch (error) {
      console.error("Prediction failed", error);
      alert(`Error processing image: ${error.response?.data?.detail || error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-dark text-white overflow-hidden">
      {/* Navbar */}
      <nav className="h-16 border-b border-gray-800 flex items-center px-6 justify-between bg-card/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold">CN</div>
          <span className="font-bold text-lg tracking-tight">EvoVis</span>
        </div>

        <div className="flex items-center gap-4">
          {imagePreview && (
            <div className="w-10 h-10 rounded border border-gray-600 overflow-hidden relative group">
              <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
            </div>
          )}
          <label className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md cursor-pointer transition-colors text-sm font-medium">
            <Upload size={16} />
            <span>Upload Image</span>
            <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
          </label>
        </div>
      </nav>

      {/* Main Area */}
      <main className="flex-1 relative flex flex-col">
        {/* Timeline Control */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-40 w-full max-w-3xl">
          <EvolutionTimeline selected={selectedModel} onSelect={setSelectedModel} />
        </div>

        {/* 3D Canvas */}
        <div className="flex-1 bg-gradient-to-b from-gray-900 to-black relative">
          <ThreeCanvas
            modelName={selectedModel}
            layerData={layerData}
            isProcessing={isProcessing}
          />

          {/* Prediction Overlay */}
          {predictions && (
            <div className="absolute bottom-6 right-6 p-4 bg-card/90 backdrop-blur border border-gray-700 rounded-xl w-64 shadow-2xl z-40">
              <h3 className="font-semibold mb-2 text-sm text-gray-300">Top Predictions</h3>
              <div className="space-y-2">
                {predictions.map((p, i) => (
                  <div key={i} className="flex justify-between items-center text-xs">
                    <span className="truncate flex-1">Class {p.class_id}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500" style={{ width: `${p.confidence * 100}%` }}></div>
                      </div>
                      <span className="w-8 text-right">{(p.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;

import React, { useState } from 'react';
import { QualityResult, SortingResult, AppMode } from '../types';
import { Check, AlertCircle, AlertTriangle, Trash2, Tag, Layers, X, Info, Activity, Database, FileCode, Cpu } from 'lucide-react';

interface AnalysisCardProps {
  mode: AppMode;
  qualityData?: QualityResult | null;
  sortingData?: SortingResult | null;
  loading: boolean;
  onClose: () => void;
}

const AnalysisCard: React.FC<AnalysisCardProps> = ({ mode, qualityData, sortingData, loading, onClose }) => {
  const [showMetadata, setShowMetadata] = useState(false);

  if (loading) {
    return (
      <div className="absolute inset-x-0 bottom-0 bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/50 p-8 z-50 rounded-t-3xl min-h-[40vh] flex flex-col items-center justify-center text-center safe-area-bottom">
        <div className="relative mb-6">
           <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl animate-pulse"></div>
           <Activity className="w-12 h-12 text-blue-400 animate-spin relative z-10" />
        </div>
        <h3 className="text-white font-semibold text-lg mb-1 tracking-tight">Processing Image</h3>
        <p className="text-slate-400 text-sm font-medium">Running neural inference...</p>
        <div className="mt-4 text-[10px] text-slate-500 font-mono">
           Loading weights from: /models/cnn_mobilenet_v2.tflite
        </div>
      </div>
    );
  }

  // Handle Quality Result
  if (mode === AppMode.QUALITY && qualityData) {
    const { predicted_class, confidence_score, freshness_percentage, features_detected } = qualityData;
    
    // Determine status color configuration
    let theme = {
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      stroke: "stroke-emerald-500",
      icon: Check,
      title: "Optimal Freshness",
      desc: "Fruit is in peak condition. Suitable for long-term storage."
    };
    
    if (freshness_percentage < 50) {
      theme = {
        color: "text-rose-400",
        bg: "bg-rose-500/10",
        border: "border-rose-500/20",
        stroke: "stroke-rose-500",
        icon: Trash2,
        title: "Rotten - Discard",
        desc: "Severe biological decay detected. Not safe for consumption."
      };
    } else if (freshness_percentage < 75) {
      theme = {
        color: "text-amber-400",
        bg: "bg-amber-500/10",
        border: "border-amber-500/20",
        stroke: "stroke-amber-500",
        icon: AlertTriangle,
        title: "Decaying - Eat Soon",
        desc: "Signs of aging detected. Consume immediately to avoid waste."
      };
    }

    // Calculate stroke dash for circle (r=36)
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (freshness_percentage / 100) * circumference;
    const StatusIcon = theme.icon;

    return (
      <div className="absolute inset-x-0 bottom-0 bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/50 shadow-2xl z-50 rounded-t-3xl max-h-[90vh] overflow-y-auto flex flex-col animate-in slide-in-from-bottom duration-300">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-white/5">
           <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Model Prediction</span>
              <h2 className="text-xl font-bold text-white tracking-tight leading-none mt-1 font-mono">
                {predicted_class}
              </h2>
           </div>
           <button 
             onClick={onClose}
             className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-slate-700 hover:text-white transition-colors"
           >
             <X className="w-5 h-5" />
           </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Main Metric Card */}
          <div className={`rounded-2xl p-4 border ${theme.border} ${theme.bg} flex items-center gap-5`}>
             {/* Circular Chart */}
             <div className="relative w-20 h-20 flex-shrink-0">
                <svg className="w-full h-full transform -rotate-90">
                  <circle cx="40" cy="40" r={radius} className="stroke-slate-800" strokeWidth="6" fill="transparent" />
                  <circle 
                    cx="40" cy="40" r={radius} 
                    className={`${theme.stroke} transition-all duration-1000 ease-out`} 
                    strokeWidth="6" 
                    fill="transparent" 
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                   <span className="text-lg font-bold text-white">{freshness_percentage}%</span>
                </div>
             </div>

             {/* Text Status */}
             <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                   <StatusIcon className={`w-5 h-5 ${theme.color}`} />
                   <h3 className={`font-bold ${theme.color}`}>{theme.title}</h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed opacity-90">
                  {theme.desc}
                </p>
             </div>
          </div>

          {/* Secondary Stats */}
          <div className="grid grid-cols-2 gap-3">
             <div className="bg-slate-800/50 rounded-xl p-3 border border-white/5">
                <div className="text-xs text-slate-500 mb-1 uppercase font-bold tracking-wider">Confidence</div>
                <div className="text-lg font-mono text-white">{(confidence_score * 100).toFixed(4)}%</div>
             </div>
             <div className="bg-slate-800/50 rounded-xl p-3 border border-white/5">
                <div className="text-xs text-slate-500 mb-1 uppercase font-bold tracking-wider">Inference Time</div>
                <div className="text-lg font-mono text-white">{qualityData.processing_time_ms}ms</div>
             </div>
          </div>

          {/* Features List */}
          <div>
             <h4 className="text-sm font-semibold text-slate-400 mb-3 flex items-center gap-2">
               <Layers className="w-4 h-4" /> Feature Maps
             </h4>
             <div className="flex flex-wrap gap-2">
               {features_detected.length > 0 ? (
                 features_detected.map((feature, i) => (
                   <span key={i} className="inline-flex items-center px-3 py-1.5 rounded-md bg-slate-800 border border-slate-700 text-xs text-slate-300 font-mono">
                      <Tag className="w-3 h-3 mr-1.5 opacity-50" />
                      {feature}
                   </span>
                 ))
               ) : (
                 <span className="text-sm text-slate-500 italic px-2">No distinctive defects localized.</span>
               )}
             </div>
          </div>

          {/* Dataset & Model Metadata (Accordion) */}
          <div className="border-t border-white/10 pt-4">
             <button 
                onClick={() => setShowMetadata(!showMetadata)}
                className="flex items-center justify-between w-full text-xs text-slate-500 uppercase font-bold tracking-wider hover:text-white transition-colors"
             >
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Training Source Metadata
                </div>
                <span>{showMetadata ? 'HIDE' : 'SHOW'}</span>
             </button>
             
             {showMetadata && (
                <div className="mt-4 bg-black/40 rounded-lg p-4 font-mono text-[10px] text-slate-400 space-y-3 border border-white/5">
                   <div className="flex items-start gap-2">
                      <FileCode className="w-3 h-3 text-blue-400 mt-0.5" />
                      <div>
                         <div className="text-slate-300 font-bold mb-0.5">DATASET SOURCE</div>
                         <div className="break-all">kagglehub.dataset_download("sriramr/fruits-fresh-and-rotten-for-classification")</div>
                      </div>
                   </div>
                   <div className="flex items-start gap-2">
                      <Cpu className="w-3 h-3 text-purple-400 mt-0.5" />
                      <div>
                         <div className="text-slate-300 font-bold mb-0.5">ARCHITECTURE</div>
                         <div>Custom CNN (MobileNetV2 Backbone)</div>
                         <div>Input: 224x224x3 • Weights: FP16 Quantized</div>
                      </div>
                   </div>
                   <div className="flex items-start gap-2">
                      <Layers className="w-3 h-3 text-emerald-400 mt-0.5" />
                      <div>
                         <div className="text-slate-300 font-bold mb-0.5">CLASSES MAPPED</div>
                         <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                            <span>0: freshapples</span>
                            <span>1: rottenapples</span>
                            <span>2: freshbananas</span>
                            <span>3: rottenbananas</span>
                            <span>4: freshoranges</span>
                            <span>5: rottenoranges</span>
                         </div>
                      </div>
                   </div>
                </div>
             )}
          </div>
        </div>

        {/* Footer Action */}
        <div className="mt-auto p-6 pt-0">
          <button 
            onClick={onClose} 
            className="w-full bg-white text-slate-900 font-bold py-4 rounded-xl hover:bg-slate-200 transition-colors active:scale-[0.98] shadow-lg"
          >
            Scan Another Sample
          </button>
        </div>
      </div>
    );
  }

  // Handle Sorting/Anomaly Result
  if (mode === AppMode.SORTING && sortingData) {
    const { anomaly_detected, misplaced_items } = sortingData;
    
    return (
      <div className="absolute inset-x-0 bottom-0 bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/50 shadow-2xl z-50 rounded-t-3xl max-h-[90vh] overflow-y-auto flex flex-col animate-in slide-in-from-bottom duration-300">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-white/5">
           <div className="flex flex-col">
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Sorter Analysis</span>
              <h2 className="text-xl font-bold text-white tracking-tight leading-none mt-1">
                Anomaly Scan
              </h2>
           </div>
           <button 
             onClick={onClose}
             className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:bg-slate-700 hover:text-white transition-colors"
           >
             <X className="w-5 h-5" />
           </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Main Status Banner */}
          <div className={`rounded-xl p-6 text-center border ${anomaly_detected ? 'bg-rose-500/10 border-rose-500/20' : 'bg-emerald-500/10 border-emerald-500/20'}`}>
             <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${anomaly_detected ? 'bg-rose-500/20 text-rose-500' : 'bg-emerald-500/20 text-emerald-500'}`}>
                {anomaly_detected ? (
                  <AlertCircle className="w-8 h-8" />
                ) : (
                  <Check className="w-8 h-8" />
                )}
             </div>
             <h2 className={`text-2xl font-bold mb-1 ${anomaly_detected ? 'text-white' : 'text-emerald-400'}`}>
               {anomaly_detected ? "Misplaced Items" : "Batch Uniform"}
             </h2>
             <p className="text-sm text-slate-400 max-w-[200px] mx-auto">
               {anomaly_detected 
                 ? "Foreign objects identified in the current batch." 
                 : "All items in this batch appear to be of the same type."}
             </p>
          </div>

          {/* List of Anomalies */}
          {misplaced_items.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                 <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Detected Objects</h3>
                 <span className="text-xs bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/10 font-mono">
                    {misplaced_items.reduce((acc, item) => acc + item.count, 0)} FOUND
                 </span>
              </div>
              
              <div className="space-y-3">
                {misplaced_items.map((item, i) => (
                  <div key={i} className="bg-slate-800/50 rounded-xl p-4 flex items-center justify-between border border-white/5 hover:border-white/10 transition-colors">
                     <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-slate-200 font-bold border border-slate-600">
                          {item.count}
                        </div>
                        <div>
                           <div className="font-bold text-white capitalize text-lg">{item.label}</div>
                           <div className="text-xs text-rose-400 flex items-center gap-1">
                             <AlertCircle className="w-3 h-3" /> Misplaced
                           </div>
                        </div>
                     </div>
                     <div className="text-right">
                       <div className="text-[10px] text-slate-500 uppercase font-bold">Confidence</div>
                       <div className="text-sm font-mono text-slate-300">{(item.confidence * 100).toFixed(0)}%</div>
                     </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State for Uniform Batch */}
          {!anomaly_detected && (
             <div className="bg-emerald-900/10 border border-emerald-500/10 rounded-xl p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
                <div>
                   <h4 className="text-sm font-bold text-emerald-400 mb-1">Sorting Complete</h4>
                   <p className="text-xs text-emerald-200/70 leading-relaxed">
                      No intervention required. The batch matches the dominant fruit type.
                   </p>
                </div>
             </div>
          )}
        </div>

        {/* Footer Action */}
        <div className="mt-auto p-6 pt-0">
          <button 
            onClick={onClose} 
            className="w-full bg-white text-slate-900 font-bold py-4 rounded-xl hover:bg-slate-200 transition-colors active:scale-[0.98] shadow-lg"
          >
            Scan Next Batch
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default AnalysisCard;
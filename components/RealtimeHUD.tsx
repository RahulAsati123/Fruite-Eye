import React from 'react';
import { QualityResult, SortingResult, AppMode } from '../types';
import { Activity, AlertTriangle, Check, Zap, Wifi } from 'lucide-react';

interface RealtimeHUDProps {
   mode: AppMode;
   qualityData: QualityResult | null;
   sortingData: SortingResult | null;
   isScanning: boolean;
}

const RealtimeHUD: React.FC<RealtimeHUDProps> = ({ mode, qualityData, sortingData, isScanning }) => {
   return (
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6">

         {/* Top Status Bar - Absolute Positioned Top Right */}
         <div className="absolute top-14 right-6 z-30 flex flex-col items-end gap-2">
            {/* Status Badge */}
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md shadow-lg transition-colors duration-300 ${isScanning ? 'bg-red-500/20 border-red-500/50 text-red-200' : 'bg-slate-800/60 border-slate-700 text-slate-300'}`}>
               <div className={`w-2 h-2 rounded-full ${isScanning ? 'bg-red-500 animate-pulse' : 'bg-slate-500'}`}></div>
               {isScanning ? 'LIVE FEED' : 'CAMERA OFF'}
            </div>

            {/* Inference Indicator */}
            {isScanning && (
               <div className="text-[10px] text-slate-300 font-mono opacity-70 flex items-center gap-1 bg-black/40 border border-white/5 px-2 py-0.5 rounded-md animate-in fade-in slide-in-from-right-2">
                  <Activity className="w-3 h-3" />
                  INFERENCE ACTIVE
               </div>
            )}

            {/* System Online */}
            <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono opacity-80 mt-1">
               <Wifi className="w-3 h-3" />
               SYSTEM ONLINE
            </div>
         </div>

         {/* Center Reticle - Only in Standby/Scanning when no data is locked */}
         {isScanning && !qualityData && !sortingData && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 border border-white/20 rounded-lg opacity-50">
               <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-blue-400"></div>
               <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-blue-400"></div>
               <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-blue-400"></div>
               <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-blue-400"></div>
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[1px] bg-blue-400/30"></div>
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1px] h-full bg-blue-400/30"></div>
            </div>
         )}

         {/* Bottom Result Panel */}
         <div className="mt-auto mb-36 px-2"> {/* Extra margin and padding for better positioning */}
            {mode === AppMode.QUALITY && qualityData && (
               <div className="bg-black/90 backdrop-blur-2xl border-2 border-white/20 rounded-2xl p-5 animate-in slide-in-from-bottom duration-300 shadow-[0_8px_32px_rgba(0,0,0,0.8)]">
                  {/* Main Info Row */}
                  <div className="flex items-center justify-between mb-4">
                     {/* Fruit Name with Status Indicator */}
                     <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${qualityData.freshness_percentage < 50
                              ? 'bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.8)]'
                              : qualityData.freshness_percentage < 75
                                 ? 'bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.8)]'
                                 : 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)]'
                           } animate-pulse`}></div>
                        <div>
                           <h2 className="text-2xl font-black text-white uppercase tracking-tight leading-none">
                              {qualityData.predicted_class.replace('fresh', '').replace('rotten', '').replace(/_/g, ' ')}
                           </h2>
                           <div className="text-xs text-slate-300 font-semibold mt-0.5">
                              Confidence: {(qualityData.confidence_score * 100).toFixed(1)}%
                           </div>
                        </div>
                     </div>

                     {/* Large Freshness Badge */}
                     <div className={`px-5 py-3 rounded-2xl font-black text-2xl shadow-2xl border-2 ${qualityData.freshness_percentage < 50
                           ? 'bg-rose-500 text-white border-rose-400'
                           : qualityData.freshness_percentage < 75
                              ? 'bg-amber-500 text-black border-amber-400'
                              : 'bg-emerald-500 text-white border-emerald-400'
                        }`}>
                        {qualityData.freshness_percentage}%
                     </div>
                  </div>

                  {/* Thick Progress Bar */}
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden mb-4 border border-slate-700">
                     <div
                        className={`h-full transition-all duration-700 ease-out shadow-lg ${qualityData.freshness_percentage < 50
                              ? 'bg-gradient-to-r from-rose-600 via-rose-500 to-rose-400'
                              : qualityData.freshness_percentage < 75
                                 ? 'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-400'
                                 : 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-400'
                           }`}
                        style={{ width: `${qualityData.freshness_percentage}%` }}
                     ></div>
                  </div>

                  {/* Bold Status Message */}
                  <div className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold border-2 ${qualityData.freshness_percentage < 50
                        ? 'bg-rose-500/30 text-rose-100 border-rose-400/50 shadow-[0_0_20px_rgba(244,63,94,0.3)]'
                        : qualityData.freshness_percentage < 75
                           ? 'bg-amber-500/30 text-amber-100 border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.3)]'
                           : 'bg-emerald-500/30 text-emerald-100 border-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
                     }`}>
                     <span className="text-xl">
                        {qualityData.freshness_percentage < 50
                           ? '⚠️'
                           : qualityData.freshness_percentage < 75
                              ? '⏰'
                              : '✓'}
                     </span>
                     <span>
                        {qualityData.freshness_percentage < 50
                           ? 'CRITICAL: Dispose Immediately'
                           : qualityData.freshness_percentage < 75
                              ? 'WARNING: Consume Soon'
                              : 'OPTIMAL: Fresh & Ready'}
                     </span>
                  </div>

                  {/* Footer Info */}
                  <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                     <span className="flex items-center gap-1">
                        <Activity className="w-3 h-3" />
                        {qualityData.processing_time_ms}ms
                     </span>
                     <span className="flex items-center gap-1 text-emerald-400">
                        <Zap className="w-3 h-3" />
                        LIVE
                     </span>
                  </div>
               </div>
            )}

            {mode === AppMode.SORTING && sortingData && (
               <div className={`backdrop-blur-md border rounded-2xl p-5 animate-in slide-in-from-bottom duration-300 shadow-2xl ${sortingData.anomaly_detected ? 'bg-rose-950/80 border-rose-500/50' : 'bg-emerald-950/80 border-emerald-500/50'}`}>
                  <div className="flex items-center gap-4">
                     <div className={`p-3 rounded-full ${sortingData.anomaly_detected ? 'bg-rose-500/20' : 'bg-emerald-500/20'}`}>
                        {sortingData.anomaly_detected ? <AlertTriangle className="w-6 h-6 text-rose-500" /> : <Check className="w-6 h-6 text-emerald-500" />}
                     </div>
                     <div>
                        <h2 className={`text-lg font-bold uppercase ${sortingData.anomaly_detected ? 'text-rose-400' : 'text-emerald-400'}`}>
                           {sortingData.anomaly_detected ? "Anomaly Detected" : "Batch Uniform"}
                        </h2>
                        <p className="text-xs text-white/70">
                           {sortingData.anomaly_detected ? "Foreign objects identified in batch." : "All items match dominant type."}
                        </p>
                     </div>
                  </div>

                  {sortingData.misplaced_items.length > 0 && (
                     <div className="mt-3 pt-3 border-t border-white/10">
                        <div className="text-xs font-mono text-white/50 mb-1">MISPLACED ITEMS:</div>
                        <div className="flex flex-wrap gap-2">
                           {sortingData.misplaced_items.map((item, i) => (
                              <span key={i} className="bg-black/40 px-2 py-1 rounded text-xs text-white font-medium border border-white/10">
                                 {item.label} (x{item.count})
                              </span>
                           ))}
                        </div>
                     </div>
                  )}
               </div>
            )}
         </div>
      </div>
   );
};

export default RealtimeHUD;
import React, { useState, useRef, useEffect } from 'react';
import { CameraHandle, AppMode, QualityResult, SortingResult } from './types';
import CameraView from './components/CameraView';
import RealtimeHUD from './components/RealtimeHUD';
import AnalysisCard from './components/AnalysisCard';
import LandingScreen from './components/LandingScreen';
import { analyzeFruitQuality, detectMisplacedFruit } from './services/geminiService';
import { initializeNotificationSystem, saveScanRecord } from './services/notificationService';
import { ScanLine, Layers, Aperture, Play, Pause, Image as ImageIcon, Bell, BellOff } from 'lucide-react';

const App: React.FC = () => {
  const [showLanding, setShowLanding] = useState(true);
  const [mode, setMode] = useState<AppMode>(AppMode.QUALITY);
  const [qualityData, setQualityData] = useState<QualityResult | null>(null);
  const [sortingData, setSortingData] = useState<SortingResult | null>(null);
  const [isLiveScanning, setIsLiveScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  const cameraRef = useRef<CameraHandle>(null);
  const scanningRef = useRef<boolean>(false);

  // Initialize notification system on mount
  useEffect(() => {
    const setupNotifications = async () => {
      const enabled = await initializeNotificationSystem();
      setNotificationsEnabled(enabled);
      if (enabled) {
        console.log('✅ Time-aware notifications enabled');
      } else {
        console.log('❌ Notifications blocked or not supported');
      }
    };
    setupNotifications();
  }, []);

  // Clear data when mode changes
  useEffect(() => {
    if (!capturedImage) {
      setQualityData(null);
      setSortingData(null);
    }
  }, [mode, capturedImage]);

  // Main Scanning Loop
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const performScan = async () => {
      if (!scanningRef.current || !cameraRef.current) return;
      if (capturedImage) return; // Don't scan if looking at a static image

      // 1. Get Frame (Non-blocking)
      const frame = cameraRef.current.getFrame();

      if (frame) {
        try {
          // 2. Analyze based on mode
          if (mode === AppMode.QUALITY) {
            const result = await analyzeFruitQuality(frame);
            setQualityData(result);
            setSortingData(null); // Clear other mode data
          } else {
            const result = await detectMisplacedFruit(frame);
            setSortingData(result);
            setQualityData(null); // Clear other mode data
          }
        } catch (e) {
          console.error("Scan frame failed", e);
          // Don't crash loop, just ignore bad frames
        }
      }

      // 3. Schedule next scan if still active
      if (scanningRef.current) {
        // Scan as fast as possible for immediate results
        timeoutId = setTimeout(performScan, 0);
      }
    };

    if (isLiveScanning) {
      scanningRef.current = true;
      // Small delay to allow camera to initialize
      timeoutId = setTimeout(performScan, 1000);
    } else {
      scanningRef.current = false;
      clearTimeout(timeoutId!);
    }

    return () => {
      scanningRef.current = false;
      clearTimeout(timeoutId!);
    };
  }, [isLiveScanning, mode, capturedImage]);

  const toggleScanning = () => {
    if (isLiveScanning) {
      setIsLiveScanning(false);
    } else {
      // Clear previous results to show "searching" state
      setCapturedImage(null); // Clear static image to return to camera
      setQualityData(null);
      setSortingData(null);
      setIsLiveScanning(true);
    }
  };

  const handleImageCaptured = async (base64: string) => {
    setCapturedImage(base64);
    setIsLiveScanning(false); // Stop live scanning
    setIsAnalyzing(true);

    // Trigger a single detailed analysis
    try {
      if (mode === AppMode.QUALITY) {
        const result = await analyzeFruitQuality(base64);
        setQualityData(result);

        // Save scan record for time-aware notifications
        if (notificationsEnabled) {
          saveScanRecord(result.predicted_class, result.freshness_percentage, base64);
          console.log('📊 Scan saved for tracking');
        }
      } else {
        const result = await detectMisplacedFruit(base64);
        setSortingData(result);
      }
    } catch (e) {
      console.error("Analysis failed", e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setQualityData(null);
    setSortingData(null);
    setIsLiveScanning(false);
  };

  // Show landing screen first
  if (showLanding) {
    return <LandingScreen onStart={() => setShowLanding(false)} />;
  }

  return (
    <div className="w-full h-screen bg-slate-950 text-white flex flex-col max-w-md mx-auto relative overflow-hidden shadow-2xl font-sans">

      {/* Modern Header */}
      <header className="absolute top-0 left-0 right-0 z-20 pt-12 pb-6 px-6 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 rounded-lg p-1.5 shadow-lg shadow-blue-900/50">
              <Aperture className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white leading-none">FruitEye</h1>
              <span className="text-[10px] font-medium text-slate-400 tracking-wide opacity-80">
                {mode === AppMode.QUALITY ? 'REALTIME QUALITY SCAN' : 'REALTIME ANOMALY SCAN'}
              </span>
            </div>
          </div>

          {/* Notification Status Indicator */}
          <div className="pointer-events-auto">
            {notificationsEnabled ? (
              <div className="flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-full px-2.5 py-1 backdrop-blur-sm">
                <Bell className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[9px] font-bold text-emerald-300 uppercase tracking-wider">Active</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 bg-slate-700/40 border border-slate-600/30 rounded-full px-2.5 py-1 backdrop-blur-sm">
                <BellOff className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Off</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Viewport */}
      <main className="flex-1 relative bg-slate-900">
        <CameraView
          ref={cameraRef}
          onImageSelected={handleImageCaptured}
          isAnalyzing={isAnalyzing}
          active={isLiveScanning}
          onRetake={handleRetake}
        />

        {/* Realtime HUD Overlay (Only visible when no static image is captured) */}
        {!capturedImage && (
          <RealtimeHUD
            mode={mode}
            qualityData={qualityData}
            sortingData={sortingData}
            isScanning={isLiveScanning}
          />
        )}
      </main>

      {/* Static Analysis Card (Only visible when image is captured) */}
      {(capturedImage || isAnalyzing) && (
        <AnalysisCard
          mode={mode}
          qualityData={qualityData}
          sortingData={sortingData}
          loading={isAnalyzing}
          onClose={() => setCapturedImage(null)}
        />
      )}

      {/* Controls Container (Fixed Bottom) */}
      {!capturedImage && (
        <div className="absolute bottom-0 left-0 right-0 z-20 bg-gradient-to-t from-slate-950 via-slate-900/90 to-transparent pt-12 pb-6 px-6 flex flex-col gap-6">

          {/* Action Row */}
          <div className="flex items-center justify-between px-2">
            {/* Upload Button */}
            <button
              onClick={() => cameraRef.current?.triggerUpload()}
              className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all active:scale-95 shadow-lg"
              aria-label="Upload Image"
            >
              <ImageIcon className="w-6 h-6" />
            </button>

            {/* Scan Toggle Button */}
            <button
              onClick={toggleScanning}
              className={`
                  group relative flex items-center justify-center
                  w-20 h-20 rounded-full border-4 
                  transition-all duration-300 ease-out shadow-2xl scale-110
                  ${isLiveScanning ? 'border-red-500/50 hover:border-red-500' : 'border-white/30 hover:border-white'}
                `}
            >
              <div className={`w-16 h-16 rounded-full group-hover:scale-95 transition-all flex items-center justify-center ${isLiveScanning ? 'bg-red-500' : 'bg-white'}`}>
                {isLiveScanning ? (
                  <Pause className="w-8 h-8 text-white fill-current" />
                ) : (
                  <Play className="w-8 h-8 text-slate-900 fill-current ml-1" />
                )}
              </div>
              {/* Pulse ring */}
              {isLiveScanning && (
                <div className="absolute inset-0 rounded-full border border-red-500 animate-ping opacity-50"></div>
              )}
            </button>

            {/* Placeholder for balance */}
            <div className="w-14 h-14"></div>
          </div>

          {/* Navigation Bar */}
          <nav className="h-16 bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-white/10 flex items-center p-1.5 shadow-xl">
            <button
              onClick={() => { setMode(AppMode.QUALITY); setIsLiveScanning(false); }}
              className={`flex-1 h-full rounded-xl flex items-center justify-center gap-2 transition-all duration-300 ${mode === AppMode.QUALITY ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20 font-semibold' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <ScanLine className="w-4 h-4" />
              <span className="text-sm">Quality</span>
            </button>

            <button
              onClick={() => { setMode(AppMode.SORTING); setIsLiveScanning(false); }}
              className={`flex-1 h-full rounded-xl flex items-center justify-center gap-2 transition-all duration-300 ${mode === AppMode.SORTING ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20 font-semibold' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              <Layers className="w-4 h-4" />
              <span className="text-sm">Sorter</span>
            </button>
          </nav>
        </div>
      )}

    </div>
  );
};

export default App;
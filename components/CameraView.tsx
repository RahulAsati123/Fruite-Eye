import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { Camera, Upload, RefreshCcw, Power, VideoOff } from 'lucide-react';
import { CameraHandle } from '../types';

interface CameraViewProps {
  onImageSelected: (base64: string) => void;
  isAnalyzing: boolean;
  active: boolean;
  onRetake?: () => void;
}

const CameraView = forwardRef<CameraHandle, CameraViewProps>(({ onImageSelected, isAnalyzing, active, onRetake }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [permissionError, setPermissionError] = useState(false);

  // Initialize Camera
  useEffect(() => {
    let currentStream: MediaStream | null = null;

    const stopCamera = () => {
      if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
      }
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      setStream(null);
    };

    const startCamera = async () => {
      try {
        currentStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });

        setStream(currentStream);
        setPermissionError(false);

        if (videoRef.current) {
          videoRef.current.srcObject = currentStream;
        }
      } catch (err) {
        console.error("Camera access denied or unavailable", err);
        setPermissionError(true);
        stopCamera();
      }
    };

    if (active) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [active]);

  const captureFrame = (returnOnly: boolean = false) => {
    if (videoRef.current && canvasRef.current && active && stream) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Downscale for faster realtime processing (max 512px)
      const MAX_SIZE = 512;
      let w = video.videoWidth;
      let h = video.videoHeight;

      // Safety check for 0 dimensions (camera starting)
      if (w === 0 || h === 0) return null;

      if (w > h) {
        if (w > MAX_SIZE) {
          h *= MAX_SIZE / w;
          w = MAX_SIZE;
        }
      } else {
        if (h > MAX_SIZE) {
          w *= MAX_SIZE / h;
          h = MAX_SIZE;
        }
      }

      canvas.width = w;
      canvas.height = h;

      const context = canvas.getContext('2d');
      if (context) {
        context.drawImage(video, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.7); // 0.7 quality for speed

        if (!returnOnly) {
          setCapturedImage(dataUrl);
          onImageSelected(dataUrl);
        }
        return dataUrl;
      }
    }
    return null;
  };

  // Capture Image function exposed to parent
  useImperativeHandle(ref, () => ({
    capture: () => {
      if (capturedImage) {
        onImageSelected(capturedImage);
        return capturedImage;
      }
      return captureFrame(false);
    },
    getFrame: () => {
      return captureFrame(true);
    },
    triggerUpload: () => {
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    }
  }));

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setCapturedImage(result);
        onImageSelected(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const retake = () => {
    setCapturedImage(null);
    if (onRetake) {
      onRetake();
    }
  };

  return (
    <div className="relative w-full h-full bg-slate-900 flex flex-col items-center justify-center overflow-hidden">
      {/* Hidden Canvas for processing */}
      <canvas ref={canvasRef} className="hidden" />
      {/* Hidden File Input for External Trigger */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Viewport */}
      <div className="w-full h-full relative flex items-center justify-center">
        {capturedImage ? (
          <div className="w-full h-full relative animate-in fade-in duration-300 flex items-center justify-center bg-black">
            {/* Blurred Background for Ambiance */}
            <div className="absolute inset-0 overflow-hidden">
              <img src={capturedImage} alt="Background" className="w-full h-full object-cover opacity-40 blur-xl scale-110" />
              <div className="absolute inset-0 bg-black/40"></div>
            </div>

            {/* Main Image Presentation */}
            <div className="relative z-10 w-full max-w-[90%] max-h-[75%] flex flex-col items-center">
              <div className="relative p-1 rounded-2xl border border-white/20 shadow-2xl bg-white/5 backdrop-blur-sm overflow-hidden">
                <img
                  src={capturedImage}
                  alt="Captured"
                  className="w-full h-full object-contain rounded-xl shadow-inner max-h-[65vh]"
                />

                {/* Scan Line Animation Effect */}
                {isAnalyzing && (
                  <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-xl">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-blue-400/80 shadow-[0_0_15px_rgba(96,165,250,0.8)] animate-[shimmer_2s_infinite] translate-y-[-100%]">
                      <style>{`
                          @keyframes scan-move {
                            0% { transform: translateY(-100%); }
                            100% { transform: translateY(500%); }
                          }
                        `}</style>
                      <div style={{ animation: 'scan-move 3s linear infinite', width: '100%', height: '2px', background: '#60A5FA', boxShadow: '0 0 10px #60A5FA' }}></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : active && !permissionError ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        ) : (
          /* System Idle / Camera Off State */
          <div className="flex flex-col items-center text-slate-500 p-8 text-center animate-in fade-in duration-500 mb-40">
            <div className="w-24 h-24 rounded-full border border-slate-700 bg-slate-800/50 flex items-center justify-center mb-6 relative">
              {permissionError ? <VideoOff className="w-10 h-10 text-rose-500" /> : <Power className="w-10 h-10 opacity-50" />}
              {!permissionError && <div className="absolute inset-0 rounded-full border border-slate-600 opacity-20 animate-ping duration-[3000ms]"></div>}
            </div>
            <h3 className="text-xl font-bold text-slate-300 tracking-tight">
              {permissionError ? "Camera Access Denied" : "Camera Deactivated"}
            </h3>
            <p className="text-sm text-slate-500 mt-2 max-w-[200px]">
              {permissionError
                ? "Please enable camera permissions in your browser settings to proceed."
                : "Initiate scan sequence to power on the neural vision sensor."}
            </p>
          </div>
        )}
      </div>

      {/* Overlay Controls (Only show retake if image is captured) */}
      {capturedImage && !isAnalyzing && (
        <button
          onClick={retake}
          className="absolute bottom-6 left-6 bg-black/60 text-white px-4 py-2.5 rounded-full backdrop-blur-md hover:bg-black/80 transition-all z-30 flex items-center gap-2 text-sm font-semibold border border-white/20 shadow-lg"
        >
          <RefreshCcw className="w-4 h-4" />
          <span>Retake</span>
        </button>
      )}
    </div>
  );
});

export default CameraView;
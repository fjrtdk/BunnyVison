'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Camera, 
  RefreshCw, 
  Info, 
  Eye, 
  ShieldAlert, 
  Sliders, 
  Sparkles, 
  Upload, 
  BookOpen, 
  Compass, 
  Zap, 
  ArrowRightLeft, 
  HelpCircle,
  Undo,
  Maximize,
  Minimize
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Preset Fallback Images for Educational Demos
interface PresetPhoto {
  id: string;
  name: string;
  url: string;
  description: string;
  biologyNote: string;
}

const PRESET_PHOTOS: PresetPhoto[] = [
  {
    id: 'fox',
    name: 'Red Fox in Green Meadow',
    url: 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=800&auto=format&fit=crop&q=80',
    description: 'A brilliant orange predator creeping through bright green grass.',
    biologyNote: 'To humans, the orange fox pops out vividly. To a rabbit (lacking red cones), both red and green merge into shades of yellowish-grey. Under rabbit vision, this stalking predator is perfectly camouflaged, demonstrating why rabbits are so highly sensitive to the slightest movement rather than color hues!'
  },
  {
    id: 'carrots',
    name: 'Carrot Patch close-up',
    url: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=800&auto=format&fit=crop&q=80',
    description: 'Bright orange carrots growing in a green soil pasture.',
    biologyNote: 'While we see radiant orange carrots, a rabbit sees them as pale yellowish-green. More importantly, if they try to look straight ahead at a carrot directly under their mouth, it enters their frontal nose blind spot! They rely on scent and facial feelers (whiskers) to locate it.'
  },
  {
    id: 'hawk',
    name: 'Hawk Hovering Overhead',
    url: 'https://images.unsplash.com/photo-1611689342806-0863700ce1e4?w=800&auto=format&fit=crop&q=80',
    description: 'A hawk soaring high against a bright blue and white sky.',
    biologyNote: 'A rabbit\'s wide 360° visual sphere means they can look straight up and monitor the entire sky. While details are blurred (lower visual acuity), they can immediately recognize high-contrast silhouetted shapes and motion patterns typical of birds of prey.'
  },
  {
    id: 'petting',
    name: 'Feeding a Treatise Hand',
    url: 'https://images.unsplash.com/photo-1585110396000-c9ffd4e4b308?w=800&auto=format&fit=crop&q=80',
    description: 'A human hand offering a slice of cabbage close to the rabbit\'s face.',
    biologyNote: 'A hand approaching straight from the front appears out of nowhere because it starts in their frontal nose blind spot. This is why rabbits startle easily when approached directly. Instead, approach slowly and gently from the side within their monocular visual field.'
  }
];

// Q&A Quick Prompt Options
const CHAT_PROMPTS = [
  "Do rabbits see carrots as orange?",
  "How wide is a rabbit's blind spot?",
  "Why do rabbits blink so rarely?",
  "How do their whiskers map their blind zone?",
  "Can rabbits see in complete darkness?"
];

export default function BunnyVisionHome() {
  // Navigation tabs for the Educational Sidebar
  const [eduTab, setEduTab] = useState<'anatomy' | 'panoramic' | 'whiskers' | 'faq'>('anatomy');
  
  // Camera & Video streams
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraPermissionRequested, setCameraPermissionRequested] = useState<boolean>(false);
  
  const videoRefBefore = useRef<HTMLVideoElement>(null);
  const videoRefAfter = useRef<HTMLVideoElement>(null);

  // Simulation Filters & Configuration
  const [showFilters, setShowFilters] = useState<boolean>(true);
  const [colorMode, setColorMode] = useState<'rabbit' | 'human'>('rabbit');
  const [dichromacyMix, setDichromacyMix] = useState<number>(1.0); // 0 = human, 1 = rabbit
  const [acuityBlur, setAcuityBlur] = useState<number>(7); // blur radius in px (0 - 18)
  const [twilightGain, setTwilightGain] = useState<number>(1.2); // brightness boost (0.8 - 2.0)
  const [twilightContrast, setTwilightContrast] = useState<number>(1.1); // contrast tweak (0.8 - 1.8)
  
  // Nose Blind Spot Controls
  const [enableBlindSpot, setEnableBlindSpot] = useState<boolean>(true);
  const [targetDistance, setTargetDistance] = useState<'close' | 'mid' | 'far'>('close'); // drives blind spot size
  const [customBlindSpotSize, setCustomBlindSpotSize] = useState<number>(24); // customized size in %
  const [blindSpotFuzz, setBlindSpotFuzz] = useState<number>(18); // fuzziness in px
  
  // Active Frame Asset (Preset or Uploaded)
  const [selectedPresetId, setSelectedPresetId] = useState<string>('fox');
  const [customImage, setCustomImage] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  
  // Draggable Split-Slider Position (%)
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDraggingSlider, setIsDraggingSlider] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Field of View (FOV) Overhead Radar interactive selection
  // "blind-front" | "overlap-binocular" | "monocular-left" | "monocular-right" | "blind-rear"
  const [selectedFovZone, setSelectedFovZone] = useState<string>('blind-front');

  // "Ask Barnaby" QA Assistant State
  const [userInput, setUserInput] = useState<string>("");
  const [botResponse, setBotResponse] = useState<string>(
    "Hello there! I'm Barnaby, your resident Lagomorph Biologist. Tap on any of my quick-start carrot boxes below, or type your query in the field to discover how my ears, eyes, and tail work together to conquer the wild!"
  );
  const [isBotLoading, setIsBotLoading] = useState<boolean>(false);

  // Sync Camera Streams
  useEffect(() => {
    if (cameraActive && stream) {
      if (videoRefBefore.current) {
        videoRefBefore.current.srcObject = stream;
      }
      if (videoRefAfter.current) {
        videoRefAfter.current.srcObject = stream;
      }
    }
  }, [cameraActive, stream]);

  // Cleanup stream on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  // Request Camera access
  const startCamera = async () => {
    setCameraPermissionRequested(true);
    setCameraError(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setStream(mediaStream);
      setCameraActive(true);
    } catch (err: any) {
      console.warn("Camera request error:", err);
      let errorMsg = "Could not access the camera. ";
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMsg += "Permission was denied by the browser. Note that in nested browser sandboxes (like this preview iframe), permissions are strictly blocked. Open this application in a separate tab to enjoy full real-time camera capability!";
      } else {
        errorMsg += "Your device might not have an active camera or hardware permissions are missing.";
      }
      setCameraError(errorMsg);
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    setStream(null);
    setCameraActive(false);
  };

  // Drag and Drop files handling
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCustomImage(event.target.result as string);
          setSelectedPresetId('custom');
          // Automatically switch to human vs rabbit comparison mode
          setSplitRatio(50);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setCustomImage(event.target.result as string);
          setSelectedPresetId('custom');
          setSplitRatio(50);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Draggable comparison helper
  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSplitRatio(percentage);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingSlider) handleMove(e.clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (isDraggingSlider && e.touches[0]) {
      handleMove(e.touches[0].clientX);
    }
  };

  useEffect(() => {
    const handleMouseUp = () => setIsDraggingSlider(false);
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // Fullscreen support: browser native combined with simulated overlay fallback
  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
      } catch (err) {
        console.warn("Native fullscreen request rejected/failed (expected in restricted sandboxed preview iframes); falling back cleanly to simulated page-level overlay.", err);
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.exitFullscreen && document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch (err) {
        console.warn("Failed to exit native fullscreen:", err);
      }
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      // Keep state in sync if user uses browser native exit controls (like Escape key)
      const isNativeFs = !!document.fullscreenElement;
      if (!isNativeFs && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Fallback for simulated fullscreen mode when native API is blocked
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };

    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  // Sync specific visual presets when selecting radar visual zones
  const selectFovZone = (zone: string) => {
    setSelectedFovZone(zone);
    setEnableBlindSpot(true);
    
    if (zone === 'blind-front') {
      setTargetDistance('close');
      setAcuityBlur(7);
      setDichromacyMix(1.0);
      setSelectedPresetId('carrots');
    } else if (zone === 'overlap-binocular') {
      setTargetDistance('mid');
      setAcuityBlur(4);
      setSelectedPresetId('petting');
    } else if (zone === 'monocular-left' || zone === 'monocular-right') {
      setTargetDistance('far');
      setAcuityBlur(9);
      setSelectedPresetId('fox');
    } else if (zone === 'blind-rear') {
      setTargetDistance('far');
      setAcuityBlur(10);
      setSelectedPresetId('hawk');
    }
  };

  // Call "Ask Barnaby" Gemini API
  const handleSpeakToBiologist = async (question: string) => {
    if (!question.trim()) return;
    setIsBotLoading(true);
    try {
      const res = await fetch("/api/gemini/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `Why/How does this happen or work: ${question}` })
      });
      const data = await res.json();
      setBotResponse(data.text);
    } catch (err) {
      console.error(err);
      setBotResponse("My veterinary transmitter is hitting static, but I can reassure you that rabbits see with phenomenal motion tracking, even in extremely faint light!");
    } finally {
      setIsBotLoading(false);
    }
  };

  // Helper polar coordinates for interactive Field of View chart
  const polarToCartesian = (centerX: number, centerY: number, radius: number, angleInDegrees: number) => {
    // 0 is straight UP, we subtract 90 to match mathematical coordinates clockwise
    const angleInRadians = (angleInDegrees - 90) * Math.PI / 180.0;
    return {
      x: centerX + (radius * Math.cos(angleInRadians)),
      y: centerY + (radius * Math.sin(angleInRadians))
    };
  };

  const describeArc = (x: number, y: number, radius: number, startAngle: number, endAngle: number) => {
    const start = polarToCartesian(x, y, radius, endAngle);
    const end = polarToCartesian(x, y, radius, startAngle);
    const largeArcFlag = endAngle - startAngle <= 180 ? "0" : "1";
    return [
      "M", x, y,
      "L", start.x, start.y,
      "A", radius, radius, 0, largeArcFlag, 0, end.x, end.y,
      "Z"
    ].join(" ");
  };

  // Determine actual rendered blind spot radius based on target distance
  const currentBlindSpotPercentage = () => {
    if (!enableBlindSpot) return 0;
    if (targetDistance === 'close') return customBlindSpotSize; // Default 24%
    if (targetDistance === 'mid') return Math.max(2, customBlindSpotSize / 2); // default 12%
    return 0; // Far distance = binocular coverage cancels nose blind spot
  };

  const activePreset = PRESET_PHOTOS.find(p => p.id === selectedPresetId);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 md:py-12 flex flex-col gap-8 min-h-screen">
      
      {/* Dynamic SVG Filter definition inject */}
      <svg className="absolute w-0 h-0 opacity-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="rabbit-dichromacy-filter">
            <feColorMatrix
              type="matrix"
              values={`
                ${(1 - 0.375 * dichromacyMix).toFixed(3)} ${(0.375 * dichromacyMix).toFixed(3)} 0.000 0 0
                ${(0.7 * dichromacyMix).toFixed(3)} ${(1 - 0.7 * dichromacyMix).toFixed(3)} 0.000 0 0
                0.000 ${(0.3 * dichromacyMix).toFixed(3)} ${(1 - 0.3 * dichromacyMix).toFixed(3)} 0 0
                0 0 0 1 0
              `}
            />
          </filter>
        </defs>
      </svg>

      {/* TOP HEADER BRANDING */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#d4cdc1] pb-6">
        <div className="flex items-center gap-4">
          <div className="bg-white border border-[#d4cdc1] p-2.5 rounded-full flex items-center justify-center shadow-md">
            {/* Custom Rabbit Ear SVG logo */}
            <svg className="w-8 h-8 text-[#5b7b61]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 2a3 3 0 0 0-3 3v12a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
              <path d="M16 4a2.5 2.5 0 0 0-2.5 2.5v9.52a4 4 0 1 0 5 0V6.5A2.5 2.5 0 0 0 16 4Z" />
              <path d="M2 21h20" />
            </svg>
          </div>
          <div>
            <h1 id="app-title" className="text-3xl md:text-4xl font-serif font-semibold text-[#3a4d3f] flex items-center gap-2">
              The Rabbit&apos;s Eye
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#5b7b61]/10 border border-[#5b7b61]/30 text-[#5b7b61]">
                BUNNYVISION
              </span>
            </h1>
            <p className="text-[#5b7b61] font-medium text-sm mt-1 max-w-xl">
              Experience a different world. Explore their panoramic blind spot, lower resolution soft focus, and red-green dichromacy.
            </p>
          </div>
        </div>

        {/* Realtime Camera Sync status */}
        <div className="flex items-center gap-3 self-start md:self-auto">
          {cameraActive ? (
            <div className="flex items-center gap-2 bg-emerald-100/80 border border-emerald-300 px-4 py-2 rounded-xl text-xs text-emerald-800 font-mono">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              CAMERA FEED LIVE
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-white border border-[#d4cdc1] px-4 py-2 rounded-xl text-xs text-[#5b7b61] font-mono">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              SIMULATED SCENARIO
            </div>
          )}
          
          <button
            onClick={cameraActive ? stopCamera : startCamera}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
              cameraActive 
                ? 'bg-[#a88a64] hover:bg-[#967954] text-white font-semibold' 
                : 'bg-[#3a4d3f] hover:bg-[#2e3e32] text-white font-semibold'
            }`}
          >
            <Camera className="w-4 h-4" />
            {cameraActive ? 'Use Presets' : 'Try Live Camera'}
          </button>
        </div>
      </header>

      {/* DETAILED CAMERA EXPLANATORY WARNING */}
      {cameraPermissionRequested && cameraError && (
        <div className="bg-white border border-[#d4cdc1] p-4 rounded-2xl flex gap-3 text-[#3a4d3f] text-xs">
          <Info className="w-5 h-5 shrink-0 text-[#a88a64]" />
          <p>{cameraError}</p>
        </div>
      )}

      {/* CORE WORKSPACE GRID */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: SIMULATOR VIEWPORT & HARDWARE CONTROLS (SPAN 7) */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {/* COMPARISON VIEWPORT */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-[#5b7b61] font-mono px-1">
              <span className="flex items-center gap-1 font-medium"><Eye className="w-3.5 h-3.5" /> Normal Human Vision (Left)</span>
              <span className="font-semibold text-[#a88a64] flex items-center gap-1"><Sparkles className="w-3 h-3" /> BunnyVision (Right)</span>
            </div>

            {/* Viewport Box containing custom clip comparison */}
            <div 
              ref={containerRef}
              onMouseMove={handleMouseMove}
              onTouchMove={handleTouchMove}
              onMouseDown={(e) => {
                // Only trigger dragging if slider button was clicked or targeted
                setIsDraggingSlider(true);
                handleMove(e.clientX);
              }}
              onTouchStart={(e) => {
                setIsDraggingSlider(true);
                if (e.touches[0]) handleMove(e.touches[0].clientX);
              }}
              className={isFullscreen 
                ? "fixed inset-0 z-50 bg-[#1c1917] flex items-center justify-center select-none cursor-ew-resize group w-screen h-screen"
                : "w-full aspect-[4/3] rounded-3xl overflow-hidden relative shadow-xl border border-[#d4cdc1] bg-white select-none cursor-ew-resize group"
              }
            >
              
              {/* LAYER 1: HUMAN VISION BACKGROUND */}
              <div className="absolute inset-0 w-full h-full">
                {cameraActive ? (
                  <video 
                    ref={videoRefBefore}
                    autoPlay 
                    playsInline 
                    muted 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <img 
                    src={customImage || activePreset?.url} 
                    alt="Human vision demonstration" 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>

              {/* LAYER 2: RABBIT VISION LAYER (Clipped of Split Ratio) */}
              <div 
                className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
                style={{
                  clipPath: `polygon(${splitRatio}% 0, 100% 0, 100% 100%, ${splitRatio}% 100%)`
                }}
              >
                <div 
                  className="w-full h-full relative"
                  style={{
                    // Apply visual acuity natural blur, color matrix filter, and twilight modifiers
                    filter: `url(#rabbit-dichromacy-filter) blur(${acuityBlur}px) brightness(${twilightGain}) contrast(${twilightContrast})`
                  }}
                >
                  {cameraActive ? (
                    <video 
                      ref={videoRefAfter}
                      autoPlay 
                      playsInline 
                      muted 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <img 
                      src={customImage || activePreset?.url} 
                      alt="Rabbit vision simulation layer" 
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  )}
                </div>

                {/* FRONTAL NOSE BLIND SPOT OVERLAY (Rendered inside the filtered rabbit view) */}
                {enableBlindSpot && currentBlindSpotPercentage() > 0 && (
                  <div 
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1c1917] pointer-events-none mix-blend-multiply opacity-90 transition-all duration-300"
                    style={{
                      width: `${currentBlindSpotPercentage()}%`,
                      height: `${currentBlindSpotPercentage() * 1.2}%`, // Rabbits visual blind spot is slightly vertically elongated
                      filter: `blur(${blindSpotFuzz}px)`,
                      boxShadow: 'inset 0 0 40px rgba(0,0,0,0.9)'
                    }}
                  />
                )}

                {/* VIBRISSAE Active Whiskers Overlay (Fired when food is super close but blind!) */}
                {enableBlindSpot && targetDistance === 'close' && (
                  <div className="absolute inset-0 w-full h-full pointer-events-none animate-pulse">
                    {/* Simulated white wispy whisker curves framing the blind center */}
                    <svg className="w-full h-full opacity-65 text-[#f5f2eb]" viewBox="0 0 400 300" fill="none">
                      {/* Left side whiskers */}
                      <path d="M 50,150 Q 150,140 180,150" stroke="currentColor" strokeWidth="1" strokeDasharray="2,3" />
                      <path d="M 40,110 Q 140,120 178,142" stroke="currentColor" strokeWidth="0.8" />
                      <path d="M 60,190 Q 155,160 182,158" stroke="currentColor" strokeWidth="0.8" />

                      {/* Right side whiskers */}
                      <path d="M 350,150 Q 250,140 220,150" stroke="currentColor" strokeWidth="1" strokeDasharray="2,3" />
                      <path d="M 360,110 Q 260,120 222,142" stroke="currentColor" strokeWidth="0.8" />
                      <path d="M 340,190 Q 245,160 218,158" stroke="currentColor" strokeWidth="0.8" />
                    </svg>
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#3a4d3f]/95 border border-[#a88a64]/60 px-3 py-1.5 rounded-lg text-[10px] font-mono font-semibold tracking-wide text-[#f2ede4] shadow-md">
                      ⚠️ TACTILE WHISKERS ACTIVE (CLOSE PROXIMITY)
                    </div>
                  </div>
                )}
              </div>

              {/* SLIDER HAND TRACK */}
              <div 
                className="absolute top-0 bottom-0 w-[4px] bg-[#a88a64] z-20 cursor-ew-resize pointer-events-none"
                style={{ left: `${splitRatio}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white border-2 border-[#a88a64] flex items-center justify-center shadow-lg pointer-events-auto">
                  <ArrowRightLeft className="w-3.5 h-3.5 text-[#a88a64]" />
                </div>
              </div>

              {/* FLOATING CORNER HUD */}
              <div className="absolute bottom-4 left-4 bg-white/95 border border-[#d4cdc1]/80 z-10 px-3 py-1.5 rounded-xl text-[10px] tracking-wider font-mono text-[#2d3a2d] font-bold shadow-sm backdrop-blur-xs">
                DRAG SLIDER TO REVEAL DIFFERENCE
              </div>

              {/* Drag/Drop Image Overlay */}
              <AnimatePresence>
                {isDraggingFile && (
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 bg-[#f2ede4]/95 border-4 border-dashed border-[#5b7b61] flex flex-col items-center justify-center p-6 text-center z-35"
                  >
                    <Upload className="w-12 h-12 text-[#a88a64] mb-4 animate-bounce" />
                    <h3 className="text-xl font-serif font-semibold text-[#3a4d3f]">Drop custom image here</h3>
                    <p className="text-sm text-[#5b7b61] mt-2 font-medium">See how your own home, yard, or pet looks under rabbit vision</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* FULLSCREEN TOGGLER BUTTON */}
              <motion.button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFullscreen();
                }}
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                animate={{
                  y: [0, -5, 0],
                }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                transition={{
                  y: {
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut"
                  },
                  scale: {
                    duration: 0.2
                  }
                }}
                className={`absolute top-4 right-4 p-2.5 rounded-xl shadow-lg target-fullscreen-trigger z-40 cursor-pointer flex items-center justify-center gap-1.5 focus:outline-none ${
                  isFullscreen 
                    ? 'bg-stone-900/90 border border-stone-800 text-stone-100 hover:bg-stone-800/90 backdrop-blur-md' 
                    : 'bg-white/95 border border-[#d4cdc1]/85 text-[#3a4d3f] hover:bg-[#f5f2eb]'
                }`}
                title={isFullscreen ? "Exit Fullscreen (Esc)" : "Enter Fullscreen"}
              >
                {isFullscreen ? (
                  <>
                    <Minimize className="w-4 h-4 text-[#a88a64]" />
                    <span className="text-[10px] font-mono font-bold tracking-wider hidden sm:inline text-stone-200">EXIT</span>
                  </>
                ) : (
                  <>
                    <Maximize className="w-4 h-4 text-[#a88a64]" />
                    <span className="text-[10px] font-mono font-bold tracking-wider hidden sm:inline">FULLSCREEN</span>
                  </>
                )}
              </motion.button>

              {/* FULLSCREEN EXCLUSIVE SCI-FI BIO-HUD Overlay */}
              {isFullscreen && (
                <div className="absolute bottom-4 right-4 bg-stone-950/85 backdrop-blur-md border border-stone-800 p-4 rounded-2xl text-[11px] font-mono text-stone-200 z-45 flex flex-col gap-1.5 max-w-xs shadow-2xl tracking-wide select-none pointer-events-none">
                  <div className="text-[10px] text-[#a88a64] font-bold uppercase tracking-wider mb-0.5 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Lagomorph Bio-HUD
                  </div>
                  <div className="h-[1px] bg-stone-800/60 my-0.5" />
                  <div><span className="text-stone-400">Acuity:</span> {acuityBlur === 0 ? 'Normal (20/20)' : `20/${20 + acuityBlur * 20}`}</div>
                  <div><span className="text-stone-400">Color Spectrum:</span> {dichromacyMix === 0 ? 'Trichromacy' : 'Dichromacy'}</div>
                  <div><span className="text-stone-400">Front blind Spot:</span> {!enableBlindSpot ? 'Deactivated' : targetDistance === 'close' ? 'Wide (Close)' : targetDistance === 'mid' ? 'Faint' : 'Far (Overlapped)'}</div>
                  <div><span className="text-stone-400">Whisker Feelers:</span> {targetDistance === 'close' ? 'Active' : 'Dormant'}</div>
                  <div><span className="text-stone-400">Crepuscular Gain:</span> {Math.round(twilightGain * 10) / 10}x</div>
                </div>
              )}
            </div>
          </div>

          {/* DYNAMIC METRICS READOUT BAR */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-[#d4cdc1] p-4 rounded-2xl text-xs shadow-xs">
            <div className="flex flex-col gap-0.5">
              <span className="text-[#5b7b61] font-mono text-[10px]">Acuity Rating</span>
              <span className="font-semibold text-[#3a4d3f]">
                {acuityBlur === 0 ? 'Human Normal (20/20)' : `Rabbit Sim (${20 + (acuityBlur * 20)}/${20 + (acuityBlur * 20) * 8})`}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[#5b7b61] font-mono text-[10px]">Color Cone Spectrum</span>
              <span className="font-semibold text-[#a88a64]">
                {dichromacyMix === 0 ? 'Trichromacy (100%)' : `Dichromacy (${Math.round(dichromacyMix * 100)}%)`}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[#5b7b61] font-mono text-[10px]/[12px]">Front Blind Spot</span>
              <span className="font-semibold text-[#3a4d3f] truncate">
                {!enableBlindSpot ? 'Deactivated' : targetDistance === 'close' ? 'Wide (Touch Whiskers)' : targetDistance === 'mid' ? 'Faint Binocular' : 'Far (Overlapped)'}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="text-[#5b7b61] font-mono text-[10px]">Active Media Source</span>
              <span className="font-semibold text-[#3a4d3f] max-w-[124px] truncate">
                {cameraActive ? 'Rear Camera' : customImage ? 'Custom Upload' : activePreset?.name}
              </span>
            </div>
          </div>

          {/* PRESETS PICKER & DRAG DRAG UPLOADS ZONE */}
          {!cameraActive && (
            <div className="bg-white border border-[#d4cdc1] p-5 rounded-2xl flex flex-col gap-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-[#3a4d3f] flex items-center gap-1.5">
                  <Compass className="w-4.5 h-4.5 text-[#5b7b61]" /> Select Preset Educational Scene
                </span>
                {customImage && (
                  <button 
                    onClick={() => {
                      setCustomImage(null);
                      setSelectedPresetId('fox');
                    }}
                    className="text-[#5b7b61] hover:text-[#3a4d3f] text-xs flex items-center gap-1 font-mono transition-colors"
                  >
                    <Undo className="w-3.5 h-3.5" /> Clear Custom Url
                  </button>
                )}
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {PRESET_PHOTOS.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      setCustomImage(null);
                      if (preset.id === 'carrots') {
                        setTargetDistance('close');
                      } else if (preset.id === 'petting') {
                        setTargetDistance('mid');
                      } else {
                        setTargetDistance('far');
                      }
                    }}
                    className={`p-2 rounded-xl text-left border flex flex-col gap-1 transition-all ${
                      selectedPresetId === preset.id && !customImage
                        ? 'bg-[#5b7b61]/10 border-[#5b7b61] text-[#3a4d3f] scale-[1.02]'
                        : 'bg-[#f5f2eb] border-[#d4cdc1] hover:border-[#a88a64]/80 text-[#5b7b61]'
                    }`}
                  >
                    <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-[#d4cdc1]/60">
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <span className="text-[11px] font-semibold truncate leading-tight mt-1 text-[#3a4d3f]">{preset.name}</span>
                  </button>
                ))}
              </div>

              {/* Dynamic Preset Biology Instruction Notes */}
              {!customImage && activePreset && (
                <div className="bg-[#e5dfd3]/80 border border-[#d4cdc1]/80 p-4 rounded-xl text-xs text-[#2d3a2d] leading-relaxed flex gap-3 shadow-3xs">
                  <Info className="w-5 h-5 text-[#5b7b61] shrink-0" />
                  <div>
                    <span className="font-semibold font-serif block text-[#3a4d3f] mb-0.5">Biological Scenario Impact:</span>
                    {activePreset.biologyNote}
                  </div>
                </div>
              )}

              {/* Upload Dropzone */}
              <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className="border-2 border-dashed border-[#d4cdc1] rounded-xl p-4 text-center cursor-pointer bg-[#f5f2eb] hover:bg-[#e5dfd3]/50 flex flex-col sm:flex-row items-center justify-center gap-3 transition-all relative overflow-hidden"
              >
                <input 
                  type="file" 
                  accept="image/*" 
                  id="file-upload" 
                  className="absolute inset-0 opacity-0 cursor-pointer" 
                  onChange={handleFileChange}
                />
                <Upload className="w-5 h-5 text-[#5b7b61] shrink-0" />
                <div className="text-left">
                  <p className="text-xs font-semibold text-[#3a4d3f]">Drag & drop your own photo here OR browse</p>
                  <p className="text-[10px] text-[#5b7b61] font-mono mt-0.5">Supports PNG, JPG, WebP. Processes entirely on device.</p>
                </div>
              </div>
            </div>
          )}

          {/* SIMULATION TACTILE CONFIGURATION CARDS */}
          <div className="bg-white border border-[#d4cdc1] p-6 rounded-3xl flex flex-col gap-6 shadow-xs">
            <h3 className="text-base font-serif font-semibold text-[#3a4d3f] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#5b7b61]" /> Tactile Rabbit Vision Adjustments
            </h3>

            {/* Slider 1: Visual Acuity (Blur) */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#3a4d3f]">Lagomorph Visual Acuity (Natural Blur)</span>
                <span className="font-mono text-[#a88a64] font-bold">
                  {acuityBlur === 0 ? 'Human Standard (20/20)' : `Rabbit Blind Distance (20/${20 + acuityBlur * 20 * 3})`}
                </span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="18" 
                step="1"
                value={acuityBlur}
                onChange={(e) => setAcuityBlur(Number(e.target.value))}
                className="w-full h-1.5 bg-[#d4cdc1] rounded-lg appearance-none cursor-pointer accent-[#5b7b61]"
              />
              <div className="flex justify-between text-[10px] text-[#5b7b61] font-mono">
                <span>20/20 Perfect</span>
                <span>Near Detail (20/80)</span>
                <span>Average Limit (20/120)</span>
                <span>Far Haze (20/200)</span>
              </div>
              <p className="text-[11px] text-[#5b7b61]/90 font-mono leading-relaxed">
                Rabbits see with roughly 20/80 to 20/160 visual acuity. They see objects mostly as smooth, hazy masses but excel at tracking silhouette updates!
              </p>
            </div>

            {/* Slider 2: Dichromat Colors Mix */}
            <div className="flex flex-col gap-2 border-t border-[#d4cdc1]/60 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#3a4d3f]">Red-Green Colorblind Filter Intensity</span>
                <span className="font-mono text-[#a88a64] font-bold">
                  {dichromacyMix === 0 ? 'Full Range Human Colors' : `Rabbit Dichromacy (${Math.round(dichromacyMix * 100)}%)`}
                </span>
              </div>
              <input 
                type="range" 
                min="0.0" 
                max="1.0" 
                step="0.05"
                value={dichromacyMix}
                onChange={(e) => setDichromacyMix(Number(e.target.value))}
                className="w-full h-1.5 bg-[#d4cdc1] rounded-lg appearance-none cursor-pointer accent-[#a88a64]"
              />
              <div className="flex justify-between text-[10px] text-[#5b7b61] font-mono">
                <span>Human (3-coned Trichromat)</span>
                <span>50% Transition</span>
                <span>Rabbit (Deuteranope Colorblind)</span>
              </div>
            </div>

            {/* Nose Blind spot section */}
            <div className="flex flex-col gap-3 border-t border-[#d4cdc1]/60 pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="enable-blind-spot"
                    checked={enableBlindSpot}
                    onChange={(e) => setEnableBlindSpot(e.target.checked)}
                    className="w-4 h-4 rounded bg-white border-[#d4cdc1] text-[#3a4d3f] focus:ring-[#5b7b61] accent-[#3a4d3f]"
                  />
                  <label htmlFor="enable-blind-spot" className="text-xs font-semibold text-[#3a4d3f] cursor-pointer">
                    Enable Nose Blind Spot Overlay
                  </label>
                </div>
                <div className="flex bg-[#f5f2eb] p-0.5 rounded-lg border border-[#d4cdc1] scale-90">
                  {(['close', 'mid', 'far'] as const).map((dist) => (
                    <button
                      key={dist}
                      onClick={() => setTargetDistance(dist)}
                      className={`text-[10px] font-mono px-2 py-1 rounded-md capitalize transition-all ${
                        targetDistance === dist
                          ? 'bg-[#3a4d3f] text-white font-semibold shadow'
                          : 'text-[#5b7b61] hover:text-[#3a4d3f]'
                      }`}
                    >
                      {dist === 'close' ? 'Close-up' : dist === 'mid' ? 'Medium' : 'Horizon'}
                    </button>
                  ))}
                </div>
              </div>

              {enableBlindSpot && (
                <div className="grid grid-cols-2 gap-4 mt-2 bg-[#f5f2eb] p-3 rounded-xl border border-[#d4cdc1]">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] text-[#3a4d3f] font-mono">Blind Spot Diameter - {customBlindSpotSize}%</span>
                    <input 
                      type="range" 
                      min="10" 
                      max="40" 
                      value={customBlindSpotSize}
                      onChange={(e) => setCustomBlindSpotSize(Number(e.target.value))}
                      className="w-full h-1 appearance-none rounded bg-[#d4cdc1] cursor-pointer accent-[#a88a64]"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] text-[#3a4d3f] font-mono">Fuzzy Fade Edge - {blindSpotFuzz}px</span>
                    <input 
                      type="range" 
                      min="5" 
                      max="30" 
                      value={blindSpotFuzz}
                      onChange={(e) => setBlindSpotFuzz(Number(e.target.value))}
                      className="w-full h-1 appearance-none rounded bg-[#d4cdc1] cursor-pointer accent-[#5b7b61]"
                    />
                  </div>
                </div>
              )}
              <p className="text-[11px] text-[#5b7b61]/95 font-mono mt-1 leading-relaxed">
                Because rabbit eyes sit high and wide on the side, they possess a 10-degree binocular blind spot directly in front of their mouth. Whiskers track food when within this zone!
              </p>
            </div>

            {/* Low Light Twilight parameters */}
            <div className="flex flex-col gap-3 border-t border-[#d4cdc1]/60 pt-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#3a4d3f]">Twilight Rod Sensitivity (Crepuscular Gain)</span>
                <span className="font-mono text-[#5b7b61] font-bold">Boost: {Math.round(twilightGain * 10) / 10}x</span>
              </div>
              <div className="flex gap-4 items-center">
                <input 
                  type="range" 
                  min="0.8" 
                  max="2.0" 
                  step="0.1"
                  value={twilightGain}
                  onChange={(e) => setTwilightGain(Number(e.target.value))}
                  className="w-full h-1.5 bg-[#d4cdc1] rounded-lg appearance-none cursor-pointer accent-[#5b7b61]"
                />
              </div>
              <p className="text-[11px] text-[#5b7b61]/95 font-mono leading-relaxed">
                Rabbits are crepuscular (dawn & dusk specialists). Their retina has an extremely high ratio of rods (light-gatherers) to cones, making their twilight vision vastly more responsive to outlines than ours.
              </p>
            </div>

          </div>

        </section>

        {/* RIGHT COLUMN: 360 PANORAMIC RECEPTOR MAP & BIOLOGY COFFEE (SPAN 5) */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          
          {/* PANORAMIC 360 OVERHEAD SVG RADAR DIAGRAM */}
          <div className="bg-white border border-[#d4cdc1] p-6 rounded-3xl flex flex-col gap-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif font-semibold text-[#3a4d3f] flex items-center gap-2">
                <Compass className="w-4.5 h-4.5 text-[#5b7b61]" /> Interactive Overhead Visual Map
              </h3>
              <span className="text-[10px] bg-[#f5f2eb] border border-[#d4cdc1] px-2 py-0.5 rounded text-[#3a4d3f] font-mono font-bold">
                360° TOTAL FIELD
              </span>
            </div>

            <p className="text-xs text-[#5b7b61] leading-relaxed font-mono">
              Tap the marked visual fields below to configure the camera filters dynamically and read specific biological adaptations!
            </p>

            {/* THE VISUAL FIELDS SVG */}
            <div className="w-full aspect-square relative bg-[#f5f2eb] rounded-2xl p-4 border border-[#d4cdc1] flex items-center justify-center">
              
              {/* Outer compass grid marks */}
              <div className="absolute inset-2 border border-[#d4cdc1]/40 rounded-full border-dashed pointer-events-none" />
              <div className="absolute inset-20 border border-[#d4cdc1]/40 rounded-full border-dashed pointer-events-none" />
              <div className="absolute top-2 left-1/2 -translate-x-1/2 text-[9px] text-[#5b7b61] font-mono font-bold">FRONT (SNOUT)</div>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[9px] text-[#5b7b61] font-mono font-bold">REAR (TAIL)</div>

              <svg viewBox="0 0 200 200" className="w-full h-full max-w-[280px]">
                {/* 1. Left Monocular Sweeping Sector (-15 to -175 deg) */}
                <path 
                  onClick={() => selectFovZone('monocular-left')}
                  className={`cursor-pointer transition-all duration-300 stroke-1 ${
                    selectedFovZone === 'monocular-left' 
                      ? 'fill-[#5b7b61]/15 stroke-[#5b7b61] filter drop-shadow-[0_0_4px_rgba(91,123,97,0.4)]'
                      : 'fill-[#e5dfd3]/10 hover:fill-[#e5dfd3]/30 stroke-[#d4cdc1]'
                  }`}
                  d={describeArc(100, 100, 90, 185, 345)} 
                />

                {/* 2. Right Monocular Sweeping Sector (15 to 175 deg) */}
                <path 
                  onClick={() => selectFovZone('monocular-right')}
                  className={`cursor-pointer transition-all duration-300 stroke-1 ${
                    selectedFovZone === 'monocular-right' 
                      ? 'fill-[#a88a64]/15 stroke-[#a88a64] filter drop-shadow-[0_0_4px_rgba(168,138,100,0.4)]'
                      : 'fill-[#e5dfd3]/10 hover:fill-[#e5dfd3]/30 stroke-[#d4cdc1]'
                  }`}
                  d={describeArc(100, 100, 90, 15, 175)} 
                />

                {/* 3. Binocular Overlap Zone (-15 to 15 deg) */}
                <path 
                  onClick={() => selectFovZone('overlap-binocular')}
                  className={`cursor-pointer transition-all duration-300 stroke-1 ${
                    selectedFovZone === 'overlap-binocular'
                      ? 'fill-[#3a4d3f]/20 stroke-[#3a4d3f] filter drop-shadow-[0_0_6px_rgba(58,77,63,0.45)]'
                      : 'fill-[#e5dfd3]/10 hover:fill-[#e5dfd3]/30 stroke-[#d4cdc1]'
                  }`}
                  d={describeArc(100, 100, 92, 345, 15)} 
                />

                {/* 4. Central Frontal Nose Blind Spot (-5 to 5 deg) - Drawn ON TOP under the Front snout */}
                <path 
                  onClick={() => selectFovZone('blind-front')}
                  className={`cursor-pointer transition-all duration-300 stroke-1 ${
                    selectedFovZone === 'blind-front'
                      ? 'fill-[#a88a64]/30 stroke-[#a88a64] filter drop-shadow-[0_0_6px_rgba(168,138,100,0.6)]'
                      : 'fill-stone-900/10 hover:fill-stone-900/20 stroke-stone-700/30'
                  }`}
                  d={describeArc(100, 100, 75, 355, 5)} 
                />

                {/* 5. Rear Blind Spot (175 to 185 deg) */}
                <path 
                  onClick={() => selectFovZone('blind-rear')}
                  className={`cursor-pointer transition-all duration-300 stroke-1 ${
                    selectedFovZone === 'blind-rear'
                      ? 'fill-[#3a4d3f]/25 stroke-[#3a4d3f] filter drop-shadow-[0_0_6px_rgba(58,77,63,0.6)]'
                      : 'fill-stone-900/5 hover:fill-stone-900/15 stroke-stone-700/20'
                  }`}
                  d={describeArc(100, 100, 85, 175, 185)} 
                />

                {/* RADAR SWEEPER LINE */}
                <circle cx="100" cy="100" r="90" fill="none" stroke="rgba(91,123,97,0.15)" strokeWidth="1" />

                {/* RABBIT OVERHEAD VECTOR DRAWING */}
                <g transform="translate(100, 100) scale(0.65)" className="pointer-events-none select-none">
                  {/* Rabbit torso / shoulder mass */}
                  <ellipse cx="0" cy="50" rx="36" ry="24" fill="#5b7b61" stroke="#3a4d3f" strokeWidth="2" />
                  
                  {/* Neck base */}
                  <ellipse cx="0" cy="20" rx="28" ry="18" fill="#3a4d3f" />
                  
                  {/* Ears extending backward */}
                  {/* Left Ear */}
                  <path d="M-12,-10 C-36,-65 -16,-95 -10,-85 C-4,-75 -4,-40 -6,-10" fill="#5b7b61" stroke="#3a4d3f" strokeWidth="2" />
                  <path d="M-10,-15 C-26,-55 -14,-80 -10,-75" fill="#e5dfd3" opacity="0.8" />
                  
                  {/* Right Ear */}
                  <path d="M12,-10 C36,-65 16,-95 10,-85 C4,-75 4,-40 6,-10" fill="#5b7b61" stroke="#3a4d3f" strokeWidth="2" />
                  <path d="M10,-15 C26,-55 14,-80 10,-75" fill="#e5dfd3" opacity="0.8" />

                  {/* Soft head shape */}
                  <path d="M-22,0 C-22,-32 -16,-45 0,-45 C16,-45 22,-32 22,0 C22,35 15,42 0,42 C-15,42 -22,35 -22,0 Z" fill="#3a4d3f" stroke="#2d3a2d" strokeWidth="2" />
                  
                  {/* Nose cap */}
                  <path d="M-6,-45 L6,-45 L0,-38 Z" fill="#a88a64" />

                  {/* Left Eye Bulging out of Side */}
                  <g transform="translate(-21, -8) rotate(-45)">
                    <ellipse cx="0" cy="0" rx="10" ry="6" fill="#2d3a2d" stroke="#a88a64" strokeWidth="1.5" />
                    <circle cx="-3" cy="0" r="1.5" fill="#ffffff" />
                  </g>

                  {/* Right Eye Bulging out of Side */}
                  <g transform="translate(21, -8) rotate(45)">
                    <ellipse cx="0" cy="0" rx="10" ry="6" fill="#2d3a2d" stroke="#a88a64" strokeWidth="1.5" />
                    <circle cx="3" cy="0" r="1.5" fill="#ffffff" />
                  </g>
                </g>
              </svg>
            </div>

            {/* SECTOR EXPLANATION BLOCK */}
            <div className={`p-4 rounded-2xl border transition-all ${
              selectedFovZone === 'blind-front' ? 'bg-[#a88a64]/10 border-[#a88a64]/50 text-[#3a4d3f]' :
              selectedFovZone === 'overlap-binocular' ? 'bg-[#3a4d3f]/10 border-[#3a4d3f]/40 text-[#2d3a2d]' :
              selectedFovZone === 'blind-rear' ? 'bg-[#e5dfd3]/45 border-[#d4cdc1] text-[#3a4d3f]' :
              'bg-[#5b7b61]/10 border-[#5b7b61]/40 text-[#2d3a2d]'
            }`}>
              <div className="flex gap-2 items-center mb-1.5 font-bold">
                <ShieldAlert className="w-4.5 h-4.5 shrink-0" />
                <span className="font-serif font-semibold text-sm capitalize">
                  {selectedFovZone.replace('-', ' ')} Active Profile
                </span>
              </div>
              
              <p className="text-xs leading-relaxed text-[#2d3a2d] font-medium">
                {selectedFovZone === 'blind-front' && (
                  "The frontal nose blind spot is a 10° wide gap. Because their eyes are locked high on the sides of the skull, they cannot see the food right beneath their snout. Placing a treat directly in front can actually scare them as they won't witness its path! Use whiskers soundings and smell to guide. Target Distance is preset close."
                )}
                {selectedFovZone === 'overlap-binocular' && (
                  "Centered in front is a small 30-degree binocular overlap zone. This is the exclusive sector where a rabbit possesses any depth, stereoscopy, and 3D perception! Because overlap is faint, they wave their ears and bob their heads vertically (parallax scanning) to measure absolute range."
                )}
                {selectedFovZone === 'monocular-left' && (
                  "The left flank sweep covers approximately 170° of monocular vision. In this huge sphere, they see wide structures and high-contrast motions independently of the right eye, guarding from foxes strolling leftward. Acuity detail is coarse, but movement triggers rapid flight reaction."
                )}
                {selectedFovZone === 'monocular-right' && (
                  "The right monocular flank stretches 170° to the right horizon. This allows them to monitor details while simultaneously grazing on grass. They can sense overhead birds of prey instantly before they approach the rabbit's shelter."
                )}
                {selectedFovZone === 'blind-rear' && (
                  "Directly behind their neck is a narrow rear blind spot, blocked slightly by their elevated ears. This is why sneaking up directly from behind will trigger panic responses. Their ears constantly pivot to fill this blind slice using acoustics."
                )}
              </p>
            </div>
          </div>

          {/* EDUCATIONAL DETAILED TABS BLOCK */}
          <div className="bg-white border border-[#d4cdc1] rounded-3xl overflow-hidden flex flex-col shadow-xs">
            <div className="flex bg-[#f5f2eb] p-1 border-b border-[#d4cdc1]/80">
              {(['anatomy', 'panoramic', 'whiskers', 'faq'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setEduTab(tab)}
                  className={`flex-1 text-xs font-mono py-2 rounded-xl text-center capitalize transition-all ${
                    eduTab === tab
                      ? 'bg-white text-[#3a4d3f] shadow-xs border border-[#d4cdc1]'
                      : 'text-[#5b7b61] hover:text-[#3a4d3f]'
                  }`}
                >
                  {tab === 'anatomy' ? 'Rods & Cones' : tab === 'panoramic' ? 'Panoramic' : tab === 'whiskers' ? 'Sensory Touch' : 'Vet FAQ'}
                </button>
              ))}
            </div>

            <div className="p-6 flex flex-col gap-4 text-xs leading-relaxed text-[#2d3a2d]">
              {eduTab === 'anatomy' && (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <BookOpen className="w-4 h-4 text-[#5b7b61]" />
                    <h4 className="font-serif font-semibold text-sm text-[#3a4d3f]">Dichromat vs. Trichromat Physiology</h4>
                  </div>
                  <p>
                    Human beings are usually trichromats: our retinas pack three types of color cones absorbing Red, Green, and Blue spectrums. Rabbits are strictly **dichromats**. They possess only two functional cone sets (Blue (~425nm) and Yellow/Green (~525nm)).
                  </p>
                  <p>
                    Because of this, red wavelengths register as an uncolored pale shade. Bright red berries or orange carrots do not stand out in their environment at all; instead, they see them in a soft, camouflaged khaki, as simulated by our SVG color filters.
                  </p>
                  <div className="bg-[#f5f2eb] p-3 rounded-xl border border-[#d4cdc1] mt-1 font-mono text-[10px] text-[#2d3a2d]">
                    <span className="text-[#a88a64] font-semibold block">⚠️ PREDATOR CAMOUFLAGE FACT:</span>
                    Because rabbits cannot separate red and green wavelengths, predators like foxes or orange-furred hunters rely on this deficiency to crawl close unnoticed!
                  </div>
                </>
              )}

              {eduTab === 'panoramic' && (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <Compass className="w-4 h-4 text-[#5b7b61]" />
                    <h4 className="font-serif font-semibold text-sm text-[#3a4d3f]">Prey Evasion & 360° Vision</h4>
                  </div>
                  <p>
                    A grazing rabbit is highly vulnerable to attacks from owls, hawks, weasels, and foxes. Placing bulging spheres on the absolute lateral sides of their skull allows light to enter from virtually any angle!
                  </p>
                  <p>
                    While we must rotate our head to look around, a rabbit can look ahead, sideways, and mostly backward simultaneously. They have a total of around **350 to 360 degrees** of vision, maintaining complete defensive coverage at all times.
                  </p>
                </>
              )}

              {eduTab === 'whiskers' && (
                <>
                  <div className="flex items-center gap-2 mb-1">
                    <Zap className="w-4 h-4 text-[#5b7b61]" />
                    <h4 className="font-serif font-semibold text-sm text-[#3a4d3f]">Vibrissae (Tactile Whiskers) Compensation</h4>
                  </div>
                  <p>
                    Rabbits possess prominent, highly sensitive whiskers (called **vibrissae**) surrounding their snout and eyes. Each whisker root goes straight into a dedicated sensory map in their brain.
                  </p>
                  <p>
                    When a rabbit drops its head close to grass or a carrot chunk, the item exits its field of view (the nose blind zone). The vibrissae brush against the plant, informing the rabbit of its exact structure, texture, and size, letting them eat safely without seeing the target!
                  </p>
                </>
              )}

              {eduTab === 'faq' && (
                <div className="flex flex-col gap-3">
                  <div>
                    <span className="text-[#a88a64] font-serif font-semibold block leading-snug">Q: Do bunnies sleep with their eyes open?</span>
                    <p className="text-[#5b7b61] mt-1">Yes, often! Rabbits have a third eyelid (nictitating membrane) that hydrates the cornea, allowing them to sleep with eyes wide open to look out for shifts in light or shadow.</p>
                  </div>
                  <div className="border-t border-[#d4cdc1]/60 pt-2">
                    <span className="text-[#a88a64] font-serif font-semibold block leading-snug">Q: Why do their eyes bob or flash side-to-side?</span>
                    <p className="text-[#5b7b61] mt-1">This is called head scanning or visual parallax. Since they lack stereoscopic depth, shifting their head up, down, or sideways tells them whether objects in the distance are moving relative to the background.</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ASK BARNABY - THE AI SCIENCE COMPANION (GEMINI INTEGRATION) */}
          <div className="bg-white border border-[#d4cdc1] p-6 rounded-3xl flex flex-col gap-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif font-semibold text-[#3a4d3f] flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5 text-[#a88a64] animate-pulse" /> Ask Barnaby the Rabbit Biologist
              </h3>
              <span className="text-[10px] bg-[#5b7b61]/10 text-[#5b7b61] border border-[#5b7b61]/30 px-2 py-0.5 rounded font-mono font-bold">
                GEMINI AI
              </span>
            </div>

            <p className="text-xs text-[#5b7b61] leading-relaxed font-mono">
              Have doubts about rabbit optical biology? Ask Barnaby, our veterinary sensory expert, any question on rabbit health, vision, or behavior:
            </p>

            {/* Answer Display Bubble */}
            <div className="bg-[#f5f2eb] border border-[#d4cdc1] p-4 rounded-2xl relative shadow-3xs">
              {/* Little quote decoration */}
              <HelpCircle className="absolute top-3 right-3 w-8 h-8 text-[#d4cdc1] opacity-40" />
              
              <div className="flex gap-3 items-start">
                <div className="w-7 h-7 rounded-full bg-[#5b7b61] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow mt-0.5">
                  B
                </div>
                <div className="flex-1 text-xs text-[#2d3a2d] leading-relaxed min-h-[50px] font-medium">
                  {isBotLoading ? (
                    <div className="flex items-center gap-2 text-[#5b7b61] py-4 font-mono">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#5b7b61]" />
                      Barnaby is consulting veterinary manuals...
                    </div>
                  ) : (
                    botResponse
                  )}
                </div>
              </div>
            </div>

            {/* QUICK PRESET QUESTION PILLS */}
            <div className="flex flex-wrap gap-2">
              {CHAT_PROMPTS.map((promptText, idx) => (
                <button
                  key={idx}
                  disabled={isBotLoading}
                  onClick={() => {
                    setUserInput(promptText);
                    handleSpeakToBiologist(promptText);
                  }}
                  className="text-[11px] bg-white hover:bg-[#e5dfd3]/40 border border-[#d4cdc1] text-[#3a4d3f] px-3 py-1.5 rounded-xl text-left transition-all font-mono shadow-3xs disabled:opacity-50"
                >
                  🥕 {promptText}
                </button>
              ))}
            </div>

            {/* Custom Input form */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleSpeakToBiologist(userInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Ask rabbit questions (e.g. Why are eyes red?)..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                disabled={isBotLoading}
                className="flex-grow bg-white border border-[#d4cdc1] hover:border-[#a88a64]/60 text-[#2d3a2d] text-xs px-4 py-2.5 rounded-xl focus:outline-none focus:border-[#5b7b61] transition-colors disabled:opacity-50 shadow-3xs"
              />
              <button
                type="submit"
                disabled={isBotLoading || !userInput.trim()}
                className="bg-[#3a4d3f] hover:bg-[#2e3e32] font-semibold text-white text-xs px-4 py-2.5 rounded-xl transition-all disabled:opacity-50 shadow-xs"
              >
                Ask
              </button>
            </form>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="mt-auto pt-8 border-t border-[#d4cdc1] text-center text-[11px] text-[#5b7b61] font-mono">
        <p>BunnyVision Simulator is a scientifically grounded biology educational toy designed for researchers and bunny lovers.</p>
        <p className="mt-1">Built with hardware-accelerated feColorMatrix SVG overlays and Gemini Pro intelligence. © 2026</p>
      </footer>

    </div>
  );
}

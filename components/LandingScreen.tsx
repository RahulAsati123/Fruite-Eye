import React from 'react';
import { Aperture, Sparkles, ArrowRight } from 'lucide-react';

interface LandingScreenProps {
    onStart: () => void;
}

const LandingScreen: React.FC<LandingScreenProps> = ({ onStart }) => {
    return (
        <div className="w-full h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white flex flex-col items-center justify-center relative overflow-hidden max-w-md mx-auto shadow-2xl">

            {/* Animated Background Elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-20 right-10 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
            </div>

            {/* Main Content */}
            <div className="relative z-10 flex flex-col items-center justify-center px-8 text-center max-w-md">

                {/* Logo/Icon */}
                <div className="mb-8 relative">
                    <div className="absolute inset-0 bg-blue-500/30 rounded-full blur-2xl animate-pulse"></div>
                    <div className="relative bg-gradient-to-br from-blue-600 to-blue-500 rounded-3xl p-6 shadow-2xl shadow-blue-900/50 border border-blue-400/30">
                        <Aperture className="w-16 h-16 text-white" strokeWidth={2.5} />
                    </div>
                </div>

                {/* App Name */}
                <h1 className="text-6xl font-black tracking-tight mb-3 bg-gradient-to-r from-white via-blue-100 to-white bg-clip-text text-transparent">
                    FruitEye
                </h1>

                {/* Tagline */}
                <p className="text-lg text-slate-300 mb-2 font-medium">
                    AI-Powered Fruit Quality Detection
                </p>

                {/* Features List */}
                <div className="flex flex-col gap-2 mb-10 mt-6">
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        <span>Real-time freshness analysis</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                        <Sparkles className="w-4 h-4 text-blue-400" />
                        <span>Smart sorting detection</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-400">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <span>Time-aware notifications</span>
                    </div>
                </div>

                {/* Start Button */}
                <button
                    onClick={onStart}
                    className="group relative bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold text-lg px-10 py-4 rounded-2xl shadow-2xl shadow-blue-900/50 transition-all duration-300 hover:scale-105 active:scale-95 border border-blue-400/30"
                >
                    <span className="flex items-center gap-3">
                        Get Started
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </span>

                    {/* Shine effect */}
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
                </button>

                {/* Version/Credit */}
                <div className="mt-12 text-xs text-slate-500 font-mono">
                    Made by Group 11 • v1.0
                </div>
            </div>

            {/* Bottom Gradient Fade */}
            <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-slate-950 to-transparent"></div>
        </div>
    );
};

export default LandingScreen;

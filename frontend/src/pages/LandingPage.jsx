import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-neutral-950 flex flex-col justify-between select-none">
      {/* Full-Screen Looping Background Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="fixed inset-0 w-full h-full object-cover z-0 filter brightness-[0.6]"
      >
        <source
          src="/assets/Doctor_consulting_pregnant_woman_202608062342.mp4"
          type="video/mp4"
        />
      </video>

      {/* Neutral Dark Overlay - Pure monochrome, no blue tint */}
      <div className="fixed inset-0 bg-black/50 z-10 pointer-events-none" />

      {/* TOP HEADER - Exact Palantir Inspired Navigation */}
      <header className="relative z-20 w-full px-8 py-6 flex items-center justify-between">
        {/* Left: Minimalist AmmaCare Branding */}
        <div 
          className="flex items-center gap-2 cursor-pointer group" 
          onClick={() => navigate('/')}
        >
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span className="text-xl font-bold tracking-tight text-white font-sans">
            AmmaCare
          </span>
        </div>

        {/* Right: Palantir Style Action Button & Icons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/portal-selection')}
            className="px-6 py-2 bg-white hover:bg-neutral-200 text-black font-medium text-sm tracking-wide transition-all cursor-pointer shadow-md rounded-none"
          >
            Get Started
          </button>
          
          <button 
            onClick={() => navigate('/portal-selection')}
            className="p-2 border border-white/20 hover:border-white/50 text-white transition-all cursor-pointer rounded-none"
            aria-label="Search"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>

          <button 
            onClick={() => navigate('/portal-selection')}
            className="p-2 border border-white/20 hover:border-white/50 text-white transition-all cursor-pointer rounded-none"
            aria-label="Menu"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </header>

      {/* CENTERED MAIN CONTENT - Pure Crisp Palantir Style Text */}
      <main className="relative z-20 flex-1 flex flex-col items-center justify-center text-center px-6 max-w-5xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="flex flex-col items-center"
        >
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-bold text-white tracking-tight leading-tight max-w-4xl font-sans drop-shadow-lg">
            Every Heartbeat Begins with a Mother&rsquo;s Courage
          </h1>
        </motion.div>
      </main>

      {/* Minimal Footer */}
      <footer className="relative z-20 px-8 py-6 flex items-center justify-between text-xs text-white/50 font-sans border-t border-white/10">
        <span>&copy; {new Date().getFullYear()} AmmaCare</span>
        <span>Maternal Health System &bull; Phase 1</span>
      </footer>
    </div>
  );
}

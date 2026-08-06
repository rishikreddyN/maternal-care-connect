import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

export default function PortalSelectionPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-screen bg-neutral-950 text-white flex flex-col justify-between px-8 py-8 relative selection:bg-white selection:text-black">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-neutral-800 pb-6">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span className="text-xl font-bold tracking-tight text-white">AmmaCare</span>
        </div>
        <button
          onClick={() => navigate('/')}
          className="text-xs uppercase tracking-wider text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          &larr; Back to Main Screen
        </button>
      </header>

      {/* Main Selection Area */}
      <main className="max-w-5xl mx-auto w-full my-auto py-12">
        <div className="text-center mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-3">
            Select Portal
          </h1>
          <p className="text-neutral-400 text-base max-w-lg mx-auto">
            Choose your designated access workspace to proceed.
          </p>
        </div>

        {/* Two Plain Large Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
          {/* Card 1: Customer */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="bg-neutral-900 border border-neutral-800 p-8 md:p-10 flex flex-col justify-between hover:border-neutral-600 transition-colors duration-200"
          >
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-4">
                Portal 01
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                Customer Portal
              </h2>
              <p className="text-neutral-400 text-sm md:text-base leading-relaxed mb-8">
                Pregnant women who want pregnancy guidance and tracking.
              </p>
            </div>

            <button
              onClick={() => navigate('/customer/auth')}
              className="w-full py-3.5 bg-white hover:bg-neutral-200 text-black font-semibold text-sm transition-all cursor-pointer"
            >
              Enter Portal &rarr;
            </button>
          </motion.div>

          {/* Card 2: Hospital Management */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="bg-neutral-900 border border-neutral-800 p-8 md:p-10 flex flex-col justify-between hover:border-neutral-600 transition-colors duration-200"
          >
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-4">
                Portal 02
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
                Hospital Management
              </h2>
              <p className="text-neutral-400 text-sm md:text-base leading-relaxed mb-8">
                Doctors and Nurses who monitor patients.
              </p>
            </div>

            <button
              onClick={() => navigate('/hospital/auth')}
              className="w-full py-3.5 bg-white hover:bg-neutral-200 text-black font-semibold text-sm transition-all cursor-pointer"
            >
              Enter Portal &rarr;
            </button>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-800 pt-6 text-center text-xs text-neutral-500 font-mono">
        AmmaCare Portal Access System
      </footer>
    </div>
  );
}

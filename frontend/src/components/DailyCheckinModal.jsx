import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import api from '../services/api';

export default function DailyCheckinModal({ isOpen, onClose, userName, userId, onCheckinComplete }) {
  // Checklist states
  const [tookIron, setTookIron] = useState(false);
  const [tookCalcium, setTookCalcium] = useState(false);
  const [drankWater, setDrankWater] = useState(false);
  const [completedExercise, setCompletedExercise] = useState(false);
  const [ateHealthy, setAteHealthy] = useState(false);

  // Mood chips state
  const [selectedMoods, setSelectedMoods] = useState([]);
  const [notes, setNotes] = useState('');

  // UI state
  const [submitting, setSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const moodOptions = [
    { label: 'Great', emoji: '😊' },
    { label: 'Good', emoji: '🙂' },
    { label: 'Okay', emoji: '😐' },
    { label: 'Not Feeling Well', emoji: '😔' },
    { label: 'Nausea', emoji: '🤢' },
    { label: 'Very Tired', emoji: '😴' },
    { label: 'Headache', emoji: '🤕' },
    { label: 'Back Pain', emoji: '🤰' },
  ];

  const checklistItems = [
    {
      id: 'iron',
      label: 'Took Iron Tablet',
      state: tookIron,
      setter: setTookIron,
      icon: (
        <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L5.595 15.12a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
      ),
    },
    {
      id: 'calcium',
      label: 'Took Calcium Tablet',
      state: tookCalcium,
      setter: setTookCalcium,
      icon: (
        <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      id: 'water',
      label: 'Drank at least 2 Litres of Water',
      state: drankWater,
      setter: setDrankWater,
      icon: (
        <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 14c0 4.418-3.582 8-8 8s-8-3.582-8-8c0-5 8-12 8-12s8 7 8 12z" />
        </svg>
      ),
    },
    {
      id: 'exercise',
      label: "Completed Today's Exercise",
      state: completedExercise,
      setter: setCompletedExercise,
      icon: (
        <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
    },
    {
      id: 'meals',
      label: 'Ate Healthy Meals',
      state: ateHealthy,
      setter: setAteHealthy,
      icon: (
        <svg className="w-5 h-5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
  ];

  // Dynamic greeting based on current hour
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const toggleMood = (label) => {
    if (selectedMoods.includes(label)) {
      setSelectedMoods(selectedMoods.filter((m) => m !== label));
    } else {
      setSelectedMoods([...selectedMoods, label]);
    }
  };

  const handleSkip = () => {
    // Record skipped in localStorage for today so it doesn't pop up again today
    const todayStr = new Date().toISOString().split('T')[0];
    localStorage.setItem(`ammacare_checkin_skipped_${userId}_${todayStr}`, 'true');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await api.post('/customer/checkin', {
        took_iron: tookIron,
        took_calcium: tookCalcium,
        drank_water: drankWater,
        completed_exercise: completedExercise,
        ate_healthy: ateHealthy,
        mood_chips: selectedMoods,
        notes,
      });

      const todayStr = new Date().toISOString().split('T')[0];
      localStorage.setItem(`ammacare_checkin_completed_${userId}_${todayStr}`, 'true');

      setIsSuccess(true);

      setTimeout(() => {
        setIsSuccess(false);
        onCheckinComplete(res.data.data);
        onClose();
      }, 1800);
    } catch (err) {
      toast.error('Failed to save daily check-in. Please try again.');
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/80 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-neutral-900 border border-neutral-800 w-full max-w-lg p-6 sm:p-8 my-8 shadow-2xl relative text-white"
        >
          {isSuccess ? (
            /* SUCCESS ANIMATION CONTAINER */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="py-16 text-center space-y-4"
            >
              <div className="w-16 h-16 bg-white text-black rounded-full flex items-center justify-center mx-auto text-3xl shadow-lg animate-bounce">
                ❤️
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight">Thank you ❤️</h2>
              <p className="text-neutral-400 text-sm font-mono max-w-xs mx-auto">
                Your daily health check has been recorded.
              </p>
            </motion.div>
          ) : (
            /* MAIN FORM CONTENT */
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Header */}
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  🌸 {getGreeting()}, {userName?.split(' ')[0] || 'Mother'}
                </h2>
                <p className="text-neutral-400 text-sm mt-1 leading-relaxed">
                  Let&rsquo;s take a minute to check on you and your baby today.
                </p>
              </div>

              {/* SECTION 1: Today's Checklist */}
              <div className="space-y-3">
                <label className="block text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-neutral-800 pb-1.5">
                  Today&rsquo;s Checklist
                </label>
                <div className="space-y-2">
                  {checklistItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => item.setter(!item.state)}
                      className={`w-full p-3 text-left text-sm font-medium border transition-all cursor-pointer flex items-center justify-between ${
                        item.state
                          ? 'bg-neutral-800 text-white border-white'
                          : 'bg-neutral-950 text-neutral-400 border-neutral-800/80 hover:border-neutral-700 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="p-1 bg-neutral-900 border border-neutral-800">
                          {item.icon}
                        </span>
                        <span>{item.label}</span>
                      </div>
                      <div
                        className={`w-5 h-5 border flex items-center justify-center text-xs ${
                          item.state ? 'bg-white text-black border-white' : 'border-neutral-600'
                        }`}
                      >
                        {item.state && '✓'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* SECTION 2: How are you feeling today? */}
              <div className="space-y-3">
                <label className="block text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-neutral-800 pb-1.5">
                  How are you feeling today?
                </label>
                <div className="flex flex-wrap gap-2">
                  {moodOptions.map((m) => {
                    const isSelected = selectedMoods.includes(m.label);
                    return (
                      <button
                        key={m.label}
                        type="button"
                        onClick={() => toggleMood(m.label)}
                        className={`px-3 py-2 text-xs font-semibold rounded-full border transition-all cursor-pointer flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-white text-black border-white shadow-md'
                            : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                        }`}
                      >
                        <span>{m.emoji}</span>
                        <span>{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 3: Additional Notes */}
              <div className="space-y-2">
                <label className="block text-xs font-mono uppercase tracking-widest text-neutral-400">
                  Additional Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows="3"
                  placeholder="Tell us how you're feeling today or mention anything unusual..."
                  className="w-full bg-neutral-950 border border-neutral-800 p-3 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-neutral-800 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleSkip}
                  className="px-4 py-3 text-xs font-mono uppercase tracking-wider text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Skip for Today
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-sm tracking-wide transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Recording...' : 'Complete Check-in'}
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

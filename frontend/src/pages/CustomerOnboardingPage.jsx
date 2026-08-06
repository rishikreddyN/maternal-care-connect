import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import useAuth from '../hooks/useAuth';
import api from '../services/api';

export default function CustomerOnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Basic Information State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [age, setAge] = useState('');
  const [phone] = useState(user?.phone || '');
  const [bloodGroup, setBloodGroup] = useState('');

  // Pregnancy Information State
  const [lmpDate, setLmpDate] = useState('');
  const [eddDate, setEddDate] = useState('');
  const [isFirstPregnancy, setIsFirstPregnancy] = useState(true);
  const [isHighRisk, setIsHighRisk] = useState(false);
  const [highRiskConditions, setHighRiskConditions] = useState([]);

  // Auto Calculations State
  const [calcWeek, setCalcWeek] = useState(null);
  const [calcDay, setCalcDay] = useState(null);
  const [calcTrimester, setCalcTrimester] = useState(null);
  const [loading, setLoading] = useState(false);

  const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
  const highRiskOptions = [
    'High Blood Pressure',
    'Diabetes',
    'Thyroid',
    'Previous Miscarriage',
    'Twins',
    'Other',
  ];

  // Helper: Format Date YYYY-MM-DD
  const formatDate = (dateObj) => {
    const d = new Date(dateObj);
    let month = '' + (d.getMonth() + 1);
    let day = '' + d.getDate();
    const year = d.getFullYear();

    if (month.length < 2) month = '0' + month;
    if (day.length < 2) day = '0' + day;

    return [year, month, day].join('-');
  };

  // Auto-calculation when LMP changes
  const handleLmpChange = (val) => {
    setLmpDate(val);
    if (!val) {
      setEddDate('');
      setCalcWeek(null);
      setCalcTrimester(null);
      return;
    }

    const lmp = new Date(val);
    if (isNaN(lmp.getTime())) return;

    // EDD = LMP + 280 days
    const edd = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000);
    setEddDate(formatDate(edd));

    // Calculate Week & Trimester from today
    calculateWeekAndTrimester(lmp);
  };

  // Auto-calculation when EDD changes
  const handleEddChange = (val) => {
    setEddDate(val);
    if (!val) {
      setLmpDate('');
      setCalcWeek(null);
      setCalcTrimester(null);
      return;
    }

    const edd = new Date(val);
    if (isNaN(edd.getTime())) return;

    // LMP = EDD - 280 days
    const lmp = new Date(edd.getTime() - 280 * 24 * 60 * 60 * 1000);
    setLmpDate(formatDate(lmp));

    calculateWeekAndTrimester(lmp);
  };

  const calculateWeekAndTrimester = (lmpObj) => {
    const today = new Date();
    const diffTime = today.getTime() - lmpObj.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0) {
      const weeks = Math.floor(diffDays / 7);
      const days = diffDays % 7;
      setCalcWeek(weeks);
      setCalcDay(days);

      if (weeks <= 12) setCalcTrimester(1);
      else if (weeks <= 27) setCalcTrimester(2);
      else setCalcTrimester(3);
    } else {
      setCalcWeek(0);
      setCalcDay(0);
      setCalcTrimester(1);
    }
  };

  const toggleCondition = (cond) => {
    if (highRiskConditions.includes(cond)) {
      setHighRiskConditions(highRiskConditions.filter((c) => c !== cond));
    } else {
      setHighRiskConditions([...highRiskConditions, cond]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/customer/onboarding', {
        full_name: fullName,
        age: age ? parseInt(age, 10) : null,
        blood_group: bloodGroup,
        lmp_date: lmpDate || null,
        edd_date: eddDate || null,
        is_first_pregnancy: isFirstPregnancy,
        is_high_risk: isHighRisk,
        high_risk_conditions: isHighRisk ? highRiskConditions : [],
        pregnancy_week: calcWeek,
        trimester: calcTrimester,
      });

      toast.success('Your profile has been set up!');
      navigate('/customer/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-neutral-950 text-white flex flex-col justify-between selection:bg-white selection:text-black">
      {/* Header */}
      <header className="px-6 py-6 border-b border-neutral-800/80 max-w-lg mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span className="text-xl font-bold tracking-tight text-white">AmmaCare</span>
        </div>
        <span className="text-xs uppercase font-mono tracking-widest text-neutral-500">Welcome Setup</span>
      </header>

      {/* Main Form Content */}
      <main className="max-w-lg w-full mx-auto px-6 py-8 flex-1 pb-32">
        <form onSubmit={handleSubmit} className="space-y-10">

          {/* Intro Reassurance Header */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-2">
              Let&rsquo;s personalize your care
            </h1>
            <p className="text-neutral-400 text-sm leading-relaxed">
              We only ask what is necessary to guide you safely through your pregnancy journey.
            </p>
          </div>

          {/* SECTION 1 — Basic Information */}
          <section className="space-y-6">
            <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 border-b border-neutral-800 pb-2">
              SECTION 1 — Basic Information
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
                required
                className="w-full bg-neutral-900 border border-neutral-800 px-4 py-3 text-white text-base focus:outline-none focus:border-white transition-colors"
              />
            </div>

            {/* Age */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Age
              </label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 28"
                min="14"
                max="60"
                className="w-full bg-neutral-900 border border-neutral-800 px-4 py-3 text-white text-base focus:outline-none focus:border-white transition-colors"
              />
            </div>

            {/* Phone Number (Read-Only if registered) */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                readOnly
                className="w-full bg-neutral-900/50 border border-neutral-800/80 px-4 py-3 text-neutral-400 text-base cursor-not-allowed"
              />
            </div>

            {/* Blood Group (Optional) */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Blood Group <span className="text-neutral-500 font-normal">(Optional)</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {bloodGroups.map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setBloodGroup(bloodGroup === bg ? '' : bg)}
                    className={`py-2.5 text-sm font-semibold transition-colors cursor-pointer border ${
                      bloodGroup === bg
                        ? 'bg-white text-black border-white'
                        : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700 hover:text-white'
                    }`}
                  >
                    {bg}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 2 — Pregnancy Information */}
          <section className="space-y-6">
            <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 border-b border-neutral-800 pb-2">
              SECTION 2 — Pregnancy Information
            </div>

            {/* LMP Date */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Last Menstrual Period (LMP)
              </label>
              <input
                type="date"
                value={lmpDate}
                onChange={(e) => handleLmpChange(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 px-4 py-3 text-white text-base focus:outline-none focus:border-white transition-colors"
              />
            </div>

            {/* EDD Date */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Expected Due Date (EDD)
              </label>
              <input
                type="date"
                value={eddDate}
                onChange={(e) => handleEddChange(e.target.value)}
                className="w-full bg-neutral-900 border border-neutral-800 px-4 py-3 text-white text-base focus:outline-none focus:border-white transition-colors"
              />
              <p className="text-xs text-neutral-500 mt-1">
                Entering LMP or EDD automatically calculates the other.
              </p>
            </div>

            {/* Live Auto Calculation Display Box */}
            <AnimatePresence>
              {calcWeek !== null && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-neutral-900 border border-neutral-800 p-5 rounded-none space-y-3"
                >
                  <div className="text-xs font-mono uppercase tracking-widest text-neutral-400">
                    Live Calculation
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-neutral-500">Current Week</p>
                      <p className="text-lg font-bold text-white">
                        Week {calcWeek} {calcDay ? `+ ${calcDay}d` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-500">Trimester</p>
                      <p className="text-lg font-bold text-white">
                        {calcTrimester === 1 ? '1st Trimester' : calcTrimester === 2 ? '2nd Trimester' : '3rd Trimester'}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Is this your first pregnancy? */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                Is this your first pregnancy?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsFirstPregnancy(true)}
                  className={`py-3 text-sm font-semibold transition-colors cursor-pointer border ${
                    isFirstPregnancy
                      ? 'bg-white text-black border-white'
                      : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => setIsFirstPregnancy(false)}
                  className={`py-3 text-sm font-semibold transition-colors cursor-pointer border ${
                    !isFirstPregnancy
                      ? 'bg-white text-black border-white'
                      : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            {/* High Risk Pregnancy? */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-2">
                High Risk Pregnancy?
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setIsHighRisk(true)}
                  className={`py-3 text-sm font-semibold transition-colors cursor-pointer border ${
                    isHighRisk
                      ? 'bg-white text-black border-white'
                      : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsHighRisk(false);
                    setHighRiskConditions([]);
                  }}
                  className={`py-3 text-sm font-semibold transition-colors cursor-pointer border ${
                    !isHighRisk
                      ? 'bg-white text-black border-white'
                      : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            {/* High Risk Conditions Checklist (Shown only if High Risk = Yes) */}
            <AnimatePresence>
              {isHighRisk && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3 pt-2"
                >
                  <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                    Select Conditions (Optional)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {highRiskOptions.map((opt) => {
                      const isChecked = highRiskConditions.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleCondition(opt)}
                          className={`p-3 text-left text-xs font-medium border transition-colors cursor-pointer flex items-center gap-2 ${
                            isChecked
                              ? 'bg-neutral-800 text-white border-white'
                              : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                          }`}
                        >
                          <span className={`w-3.5 h-3.5 border flex items-center justify-center text-[10px] ${isChecked ? 'bg-white text-black border-white' : 'border-neutral-600'}`}>
                            {isChecked && '✓'}
                          </span>
                          <span>{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </section>

          {/* Sticky Bottom Container & Continue Button */}
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-neutral-950/90 backdrop-blur-md border-t border-neutral-800/80 z-50">
            <div className="max-w-lg mx-auto">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-full bg-white hover:bg-neutral-200 text-black font-bold text-base tracking-wide transition-all cursor-pointer shadow-xl disabled:opacity-50"
              >
                {loading ? 'Saving Profile...' : 'Continue →'}
              </button>
            </div>
          </div>

        </form>
      </main>
    </div>
  );
}

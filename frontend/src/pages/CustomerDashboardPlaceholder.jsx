import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import api from '../services/api';
import DailyCheckinModal from '../components/DailyCheckinModal';
import AIPregnancyAssistantPanel from '../components/AIPregnancyAssistantPanel';

export default function CustomerDashboardPlaceholder() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check-in modal state
  const [isCheckinModalOpen, setIsCheckinModalOpen] = useState(false);
  const [todayCheckin, setTodayCheckin] = useState({ completed: false, time: null, checkin: null });

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/customer/dashboard');
        const dbData = res.data.data;
        setData(dbData);

        const checkinInfo = dbData.todayCheckin || { completed: false };
        setTodayCheckin(checkinInfo);

        // Check if skipped or completed today in localStorage
        const todayStr = new Date().toISOString().split('T')[0];
        const isSkipped = localStorage.getItem(`ammacare_checkin_skipped_${user?.id}_${todayStr}`);

        if (!checkinInfo.completed && !isSkipped) {
          setIsCheckinModalOpen(true);
        }
      } catch (err) {
        console.error('Error fetching customer dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    if (user?.id) {
      fetchDashboard();
    }
  }, [user?.id]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleCheckinComplete = (result) => {
    setTodayCheckin({
      completed: true,
      time: result.time,
      checkin: result.checkin,
    });
  };

  const profile = data?.profile;
  const nurse = data?.assignedNurse;

  return (
    <div className="min-h-screen w-screen bg-neutral-950 text-white p-6 md:p-10 flex flex-col justify-between selection:bg-white selection:text-black">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-neutral-800 pb-6 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span className="text-xl font-bold tracking-tight text-white">AmmaCare</span>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 border border-neutral-800 hover:border-neutral-600 text-neutral-300 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
        >
          Logout
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto w-full my-auto py-8">
        {loading ? (
          <div className="text-center py-20 text-neutral-400 text-sm font-mono">
            Loading maternal profile...
          </div>
        ) : (
          <div className="space-y-8">

            {/* Welcome Header & Today's Status Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-800 pb-6">
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-2">
                  Maternal Care Workspace
                </div>
                <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
                  Welcome, {data?.customer?.full_name || user?.full_name}
                </h1>
              </div>

              {/* Today's Check-in Completion Status Badge */}
              <div className="bg-neutral-900 border border-neutral-800 p-4 min-w-[220px] flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase font-mono text-neutral-500">Today&rsquo;s Check-in</p>
                  {todayCheckin.completed ? (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-emerald-400 text-sm">✅</span>
                      <span className="text-sm font-bold text-white">Completed</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-amber-400 text-sm">⏳</span>
                      <span className="text-sm font-bold text-neutral-400">Pending</span>
                    </div>
                  )}
                  {todayCheckin.completed && todayCheckin.time && (
                    <p className="text-[10px] font-mono text-neutral-400 mt-0.5">
                      Time: {todayCheckin.time}
                    </p>
                  )}
                </div>

                <button
                  onClick={() => setIsCheckinModalOpen(true)}
                  className="px-3 py-1.5 bg-neutral-950 border border-neutral-800 hover:border-white text-[11px] font-semibold text-white uppercase tracking-wider transition-colors cursor-pointer"
                >
                  {todayCheckin.completed ? 'Review' : 'Start'}
                </button>
              </div>
            </div>

            {/* Grid Layout: Left Column (Pregnancy Summary & Nurse Card) + Right Column (AI Assistant Panel) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

              {/* LEFT COLUMN */}
              <div className="space-y-6">

                {/* CARD 1: Pregnancy Information */}
                <div className="bg-neutral-900 border border-neutral-800 p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-4 border-b border-neutral-800 pb-2">
                      Pregnancy Summary
                    </div>

                    {profile ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-neutral-950 p-3.5 border border-neutral-800">
                            <p className="text-xs text-neutral-500">Current Week</p>
                            <p className="text-xl font-bold text-white">Week {profile.pregnancy_week || 'N/A'}</p>
                          </div>
                          <div className="bg-neutral-950 p-3.5 border border-neutral-800">
                            <p className="text-xs text-neutral-500">Trimester</p>
                            <p className="text-xl font-bold text-white">
                              {profile.trimester ? `${profile.trimester}nd Trimester` : 'N/A'}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm text-neutral-300 font-mono">
                          <div>
                            <span className="text-neutral-500">DUE DATE:</span>{' '}
                            <span className="text-white font-semibold">
                              {profile.edd_date ? new Date(profile.edd_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not set'}
                            </span>
                          </div>
                          <div>
                            <span className="text-neutral-500">BLOOD GROUP:</span>{' '}
                            <span className="text-white font-semibold">{profile.blood_group || 'Not specified'}</span>
                          </div>
                          <div>
                            <span className="text-neutral-500">AGE:</span>{' '}
                            <span className="text-white font-semibold">{profile.age || 'N/A'} yrs</span>
                          </div>
                          <div>
                            <span className="text-neutral-500">FIRST PREGNANCY:</span>{' '}
                            <span className="text-white font-semibold">{profile.is_first_pregnancy ? 'Yes' : 'No'}</span>
                          </div>
                        </div>

                        {/* High Risk Status Badge */}
                        {profile.is_high_risk ? (
                          <div className="p-3 bg-neutral-950 border border-rose-500/40 text-rose-300 text-xs font-mono">
                            <p className="font-semibold uppercase tracking-wider mb-1">⚠️ High Risk Factors</p>
                            <p className="text-neutral-400">
                              {profile.high_risk_conditions && profile.high_risk_conditions.length > 0
                                ? profile.high_risk_conditions.join(', ')
                                : 'Monitored pregnancy conditions'}
                            </p>
                          </div>
                        ) : (
                          <div className="p-2.5 bg-neutral-950 border border-neutral-800 text-neutral-400 text-xs font-mono">
                            Standard Care Status &bull; Low Risk
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-neutral-400 text-sm py-4">
                        No pregnancy profile set up yet.{' '}
                        <button
                          onClick={() => navigate('/customer/onboarding')}
                          className="text-white underline font-semibold cursor-pointer"
                        >
                          Complete Onboarding &rarr;
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* CARD 2: Assigned Nurse Card */}
                <div className="bg-neutral-900 border border-neutral-800 p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-4 border-b border-neutral-800 pb-2">
                      Assigned Caregiver
                    </div>

                    {nurse ? (
                      <div className="space-y-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-white text-black font-bold flex items-center justify-center text-lg">
                            {nurse.full_name.charAt(0)}
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-white">{nurse.full_name}</h3>
                            <span className="text-xs font-mono uppercase tracking-wider text-neutral-400">
                              Nurse &bull; Primary Monitor
                            </span>
                          </div>
                        </div>

                        <div className="bg-neutral-950 p-4 border border-neutral-800 space-y-2 text-sm font-mono text-neutral-300">
                          <div>
                            <span className="text-neutral-500">HOSPITAL:</span>{' '}
                            <span className="text-white font-semibold">{nurse.hospital_name}</span>
                          </div>
                          <div>
                            <span className="text-neutral-500">EMAIL:</span>{' '}
                            <span className="text-white font-semibold">{nurse.email}</span>
                          </div>
                          <div>
                            <span className="text-neutral-500">ASSIGNED:</span>{' '}
                            <span className="text-white">
                              {new Date(nurse.assigned_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-neutral-950 p-6 border border-neutral-800 text-center space-y-3">
                        <div className="text-xs font-mono text-neutral-400 uppercase tracking-wider">
                          Nurse Assignment Pending
                        </div>
                        <p className="text-neutral-300 text-xs leading-relaxed">
                          Our balanced allocation engine is finding an available nurse for your primary care.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN: AI Pregnancy Assistant Panel */}
              <div>
                <AIPregnancyAssistantPanel
                  userName={data?.customer?.full_name || user?.full_name}
                  profile={profile}
                />
              </div>

            </div>

          </div>
        )}
      </main>

      {/* Auto Check-in Modal Component */}
      <DailyCheckinModal
        isOpen={isCheckinModalOpen}
        onClose={() => setIsCheckinModalOpen(false)}
        userName={data?.customer?.full_name || user?.full_name}
        userId={user?.id}
        onCheckinComplete={handleCheckinComplete}
      />

      {/* Footer */}
      <footer className="text-center text-xs text-neutral-600 font-mono">
        AmmaCare Customer Portal &bull; RAG Integrated
      </footer>
    </div>
  );
}

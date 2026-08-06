import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';

export default function PatientDetailDrawer({ isOpen, onClose, patientId }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'reports'
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedReportId, setExpandedReportId] = useState(null);

  useEffect(() => {
    if (isOpen && patientId) {
      fetchPatientDetail();
    }
  }, [isOpen, patientId]);

  const fetchPatientDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/hospital/nurse/patient/${patientId}`);
      setPatientData(res.data.data);
      // Default expand the first (newest) report
      if (res.data.data?.checkins && res.data.data.checkins.length > 0) {
        setExpandedReportId(res.data.data.checkins[0].id);
      }
    } catch (err) {
      console.error('Error fetching patient detail:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const customer = patientData?.customer;
  const profile = patientData?.profile;
  const checkins = patientData?.checkins || [];
  const todayRecord = patientData?.todayRecord;

  const toggleReportExpand = (id) => {
    setExpandedReportId(expandedReportId === id ? null : id);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end bg-neutral-950/80 backdrop-blur-md">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="w-full max-w-2xl h-full bg-neutral-900 border-l border-neutral-800 flex flex-col justify-between text-white shadow-2xl overflow-hidden"
        >
          {/* Top Fixed Header */}
          <header className="p-6 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90 backdrop-blur-sm sticky top-0 z-10">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">
                Patient Medical File
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                {customer?.full_name || 'Patient Detail'}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full border border-neutral-800 hover:border-neutral-600 flex items-center justify-center text-neutral-400 hover:text-white transition-colors cursor-pointer text-sm"
            >
              ✕
            </button>
          </header>

          {/* Navigation Tabs Bar */}
          <nav className="flex border-b border-neutral-800 bg-neutral-950 px-6">
            <button
              onClick={() => setActiveTab('overview')}
              className={`py-3.5 px-4 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer border-b-2 -mb-px ${
                activeTab === 'overview'
                  ? 'border-white text-white'
                  : 'border-transparent text-neutral-500 hover:text-neutral-300'
              }`}
            >
              1. Overview
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`py-3.5 px-4 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer border-b-2 -mb-px flex items-center gap-2 ${
                activeTab === 'reports'
                  ? 'border-white text-white'
                  : 'border-transparent text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <span>2. Daily Reports</span>
              {checkins.length > 0 && (
                <span className="px-1.5 py-0.5 bg-neutral-800 text-[10px] rounded-full font-mono">
                  {checkins.length}
                </span>
              )}
            </button>
          </nav>

          {/* Tab Content Container */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {loading ? (
              <div className="text-center py-20 text-neutral-500 font-mono text-sm">
                Fetching patient records...
              </div>
            ) : activeTab === 'overview' ? (
              /* ============================================================ */
              /* TAB 1: OVERVIEW TAB                                          */
              /* ============================================================ */
              <div className="space-y-6">

                {/* Quick Summary Cards Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-neutral-950 p-3.5 border border-neutral-800">
                    <p className="text-[10px] text-neutral-500 font-mono uppercase">Current Week</p>
                    <p className="text-lg font-bold text-white mt-0.5">
                      Week {profile?.pregnancy_week || 'N/A'}
                    </p>
                  </div>
                  <div className="bg-neutral-950 p-3.5 border border-neutral-800">
                    <p className="text-[10px] text-neutral-500 font-mono uppercase">Blood Group</p>
                    <p className="text-lg font-bold text-white mt-0.5">
                      {profile?.blood_group || 'N/A'}
                    </p>
                  </div>
                  <div className="bg-neutral-950 p-3.5 border border-neutral-800">
                    <p className="text-[10px] text-neutral-500 font-mono uppercase">Risk Level</p>
                    <p className={`text-sm font-bold mt-1 uppercase ${profile?.is_high_risk ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {profile?.is_high_risk ? '⚠️ High Risk' : 'Standard'}
                    </p>
                  </div>
                  <div className="bg-neutral-950 p-3.5 border border-neutral-800">
                    <p className="text-[10px] text-neutral-500 font-mono uppercase">Last Check-in</p>
                    <p className="text-xs font-bold text-white mt-1">
                      {todayRecord ? 'Today Done' : checkins.length > 0 ? new Date(checkins[0].checkin_date).toLocaleDateString() : 'No Check-ins'}
                    </p>
                  </div>
                </div>

                {/* Patient Information Grid */}
                <div className="bg-neutral-950 border border-neutral-800 p-6 space-y-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-neutral-800 pb-2">
                    Patient Profile Information
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                    <div>
                      <p className="text-neutral-500 uppercase">Full Name</p>
                      <p className="text-sm font-bold text-white mt-0.5">{customer?.full_name}</p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Age</p>
                      <p className="text-sm font-bold text-white mt-0.5">{profile?.age || 'N/A'} yrs</p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Blood Group</p>
                      <p className="text-sm font-bold text-white mt-0.5">{profile?.blood_group || 'Not specified'}</p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Trimester</p>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {profile?.trimester ? `${profile.trimester}nd Trimester` : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Expected Delivery Date (EDD)</p>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {profile?.edd_date ? new Date(profile.edd_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Phone Number</p>
                      <p className="text-sm font-bold text-white mt-0.5">{customer?.phone}</p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Emergency Contact</p>
                      <p className="text-sm font-bold text-white mt-0.5">{customer?.phone || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-neutral-500 uppercase">Assigned Date</p>
                      <p className="text-sm font-bold text-white mt-0.5">
                        {patientData?.assigned_at ? new Date(patientData.assigned_at).toLocaleDateString() : 'N/A'}
                      </p>
                    </div>
                  </div>

                  {/* High Risk Details */}
                  {profile?.is_high_risk && (
                    <div className="pt-3 border-t border-neutral-800 space-y-2">
                      <p className="text-xs font-mono uppercase text-rose-400 font-semibold">
                        ⚠️ High Risk Factors Checklist
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {profile.high_risk_conditions && profile.high_risk_conditions.length > 0 ? (
                          profile.high_risk_conditions.map((cond) => (
                            <span key={cond} className="px-2.5 py-1 bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-mono">
                              {cond}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-neutral-400 font-mono">Monitored High Risk Pregnancy</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              /* ============================================================ */
              /* TAB 2: DAILY REPORTS TAB                                     */
              /* ============================================================ */
              <div className="space-y-6">

                {/* Today's Status Summary Box */}
                <div className="bg-neutral-950 border border-neutral-800 p-5 space-y-3">
                  <div className="text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-neutral-800 pb-2">
                    Today&rsquo;s Status Summary ({new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
                  </div>

                  {todayRecord ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                      <div>
                        <span className="text-neutral-500 block">Medicine:</span>
                        <span className="font-bold text-white">
                          {todayRecord.took_iron || todayRecord.took_calcium ? '✅ Completed' : '❌ Missed'}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Water Intake:</span>
                        <span className="font-bold text-white">
                          {todayRecord.drank_water ? '✅ Completed' : '❌ Missed'}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Exercise:</span>
                        <span className="font-bold text-white">
                          {todayRecord.completed_exercise ? '✅ Completed' : '❌ Missed'}
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 block">Mood:</span>
                        <span className="font-bold text-white">
                          {todayRecord.mood_chips && todayRecord.mood_chips.length > 0 ? todayRecord.mood_chips.join(', ') : '🙂 Good'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs font-mono text-neutral-400 py-1">
                      ⏳ Today&rsquo;s daily check-in has not been submitted by the patient yet.
                    </div>
                  )}
                </div>

                {/* Chronological Expandable Reports List (Newest First) */}
                <div className="space-y-4">
                  <div className="text-xs font-mono uppercase tracking-widest text-neutral-400">
                    Daily Report History ({checkins.length})
                  </div>

                  {checkins.length === 0 ? (
                    <div className="bg-neutral-950 border border-neutral-800 p-12 text-center text-neutral-500 font-mono text-sm">
                      No daily reports submitted yet.
                    </div>
                  ) : (
                    checkins.map((rep) => {
                      const isExpanded = expandedReportId === rep.id;
                      const checkinTimeFormatted = rep.checkin_time
                        ? new Date(rep.checkin_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
                        : 'Recorded';

                      return (
                        <div
                          key={rep.id}
                          className="bg-neutral-950 border border-neutral-800 hover:border-neutral-700 transition-colors"
                        >
                          {/* Card Header (Click to expand) */}
                          <div
                            onClick={() => toggleReportExpand(rep.id)}
                            className="p-4 flex items-center justify-between cursor-pointer select-none"
                          >
                            <div>
                              <p className="text-sm font-bold text-white font-mono">
                                {new Date(rep.checkin_date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                              </p>
                              <p className="text-xs text-neutral-500 font-mono mt-0.5">
                                Completed at {checkinTimeFormatted}
                              </p>
                            </div>

                            <div className="flex items-center gap-3">
                              {rep.mood_chips && rep.mood_chips.length > 0 && (
                                <span className="px-2.5 py-1 bg-neutral-900 border border-neutral-800 text-xs font-medium text-white rounded-full">
                                  {rep.mood_chips[0]}
                                </span>
                              )}
                              <span className="text-neutral-500 font-mono text-xs">
                                {isExpanded ? '▲' : '▼'}
                              </span>
                            </div>
                          </div>

                          {/* Expanded Content */}
                          {isExpanded && (
                            <div className="px-4 pb-5 pt-2 border-t border-neutral-800/80 space-y-4 text-xs font-mono">

                              {/* Mood Chips */}
                              {rep.mood_chips && rep.mood_chips.length > 0 && (
                                <div>
                                  <p className="text-neutral-500 uppercase mb-1">Mood & Feelings</p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {rep.mood_chips.map((m) => (
                                      <span key={m} className="px-2.5 py-1 bg-neutral-900 border border-neutral-800 text-white rounded-full">
                                        {m}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Checklist */}
                              <div className="space-y-1.5">
                                <p className="text-neutral-500 uppercase">Checklist Progress</p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-neutral-300">
                                  <div>{rep.took_iron ? '✅ Iron Tablet' : '❌ Iron Tablet'}</div>
                                  <div>{rep.took_calcium ? '✅ Calcium Tablet' : '❌ Calcium Tablet'}</div>
                                  <div>{rep.drank_water ? '✅ Water Intake (2L+)' : '❌ Water Intake'}</div>
                                  <div>{rep.completed_exercise ? '✅ Daily Exercise' : '❌ Daily Exercise'}</div>
                                  <div>{rep.ate_healthy ? '✅ Healthy Meals' : '❌ Healthy Meals'}</div>
                                </div>
                              </div>

                              {/* Patient Notes */}
                              {rep.notes && (
                                <div className="p-3 bg-neutral-900 border border-neutral-800 space-y-1">
                                  <p className="text-neutral-500 uppercase">Patient Notes</p>
                                  <p className="text-neutral-300 italic">&ldquo;{rep.notes}&rdquo;</p>
                                </div>
                              )}

                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="p-4 border-t border-neutral-800 bg-neutral-950 text-center text-xs text-neutral-600 font-mono">
            AmmaCare Clinical Patient File &bull; Phase 2
          </footer>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

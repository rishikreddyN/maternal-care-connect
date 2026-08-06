import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import api from '../services/api';
import PatientDetailDrawer from '../components/PatientDetailDrawer';

export default function HospitalDashboardPlaceholder() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // State for Nurse View
  const [nurseData, setNurseData] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState(null);

  // State for Doctor View
  const [doctorData, setDoctorData] = useState(null);
  const [loading, setLoading] = useState(true);

  const role = user?.role || 'nurse';

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        if (role === 'nurse') {
          const res = await api.get('/hospital/nurse/patients');
          setNurseData(res.data.data);
        } else if (role === 'doctor') {
          const res = await api.get('/hospital/doctor/overview');
          setDoctorData(res.data.data);
        }
      } catch (err) {
        console.error('Error fetching hospital dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [role]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  // Filter patients for nurse view
  const filteredPatients = (nurseData?.patients || []).filter((p) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      p.full_name?.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q) ||
      p.blood_group?.toLowerCase().includes(q) ||
      (p.high_risk_conditions && p.high_risk_conditions.some((c) => c.toLowerCase().includes(q)))
    );
  });

  return (
    <div className="min-h-screen w-screen bg-neutral-950 text-white p-6 md:p-10 flex flex-col justify-between selection:bg-white selection:text-black">
      {/* Top Header */}
      <header className="flex items-center justify-between border-b border-neutral-800 pb-6 max-w-6xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <div>
            <span className="text-xl font-bold tracking-tight text-white block">AmmaCare</span>
            <span className="text-xs font-mono uppercase tracking-wider text-neutral-400">
              {user?.hospital_name || 'Hospital'} &bull; {role.toUpperCase()} CONSOLE
            </span>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 border border-neutral-800 hover:border-neutral-600 text-neutral-300 hover:text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
        >
          Logout
        </button>
      </header>

      {/* Main Workspace */}
      <main className="max-w-6xl mx-auto w-full my-auto py-8 flex-1">
        {loading ? (
          <div className="text-center py-20 text-neutral-500 font-mono text-sm">
            Loading clinical records...
          </div>
        ) : role === 'nurse' ? (
          /* ============================================================ */
          /* NURSE DASHBOARD — PATIENT MANAGEMENT SCREEN                  */
          /* ============================================================ */
          <div className="space-y-8">
            {/* Header & Stats Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-800 pb-6">
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-1">
                  Nurse Patient Management
                </div>
                <h1 className="text-3xl font-bold text-white tracking-tight">
                  Assigned Pregnant Women
                </h1>
                <p className="text-xs text-neutral-500 mt-1 font-mono">
                  Click on any patient card to view full profile & daily health reports.
                </p>
              </div>

              {/* Total Assigned Counter */}
              <div className="bg-neutral-900 border border-neutral-800 px-6 py-3 flex items-center gap-4">
                <div>
                  <p className="text-xs text-neutral-500 uppercase tracking-wider font-mono">Assigned Capacity</p>
                  <p className="text-xl font-bold text-white">
                    {nurseData?.totalAssigned || 0} <span className="text-neutral-500 text-sm">/ 20 Max</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Search Input Bar */}
            <div className="max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search patient by name, phone, blood group, or risk condition..."
                className="w-full bg-neutral-900 border border-neutral-800 px-4 py-3 text-white placeholder-neutral-500 text-sm focus:outline-none focus:border-white transition-colors"
              />
            </div>

            {/* Patient Cards List (CLICKABLE) */}
            {filteredPatients.length === 0 ? (
              <div className="bg-neutral-900 border border-neutral-800 p-12 text-center text-neutral-400 text-sm font-mono">
                {searchQuery ? 'No matching patients found.' : 'No patients currently assigned to you.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredPatients.map((pt) => (
                  <div
                    key={pt.id}
                    onClick={() => setSelectedPatientId(pt.id)}
                    className="bg-neutral-900 border border-neutral-800 p-6 flex flex-col justify-between space-y-4 hover:border-white transition-all cursor-pointer group shadow-lg"
                  >
                    <div>
                      {/* Name & Risk Badge */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-white tracking-tight group-hover:text-neutral-200">
                            {pt.full_name}
                          </h3>
                          <p className="text-[11px] font-mono text-neutral-500 group-hover:text-white transition-colors">
                            View File &rarr;
                          </p>
                        </div>
                        {pt.is_high_risk ? (
                          <span className="px-2 py-0.5 bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-mono uppercase tracking-wider">
                            HIGH RISK
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-neutral-950 border border-neutral-800 text-neutral-400 text-[10px] font-mono uppercase tracking-wider">
                            Standard
                          </span>
                        )}
                      </div>

                      {/* Details Grid */}
                      <div className="space-y-2 text-xs font-mono text-neutral-300 border-t border-b border-neutral-800 py-3 my-2">
                        <div className="flex justify-between">
                          <span className="text-neutral-500">AGE:</span>
                          <span className="text-white font-medium">{pt.age} yrs</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">BLOOD GROUP:</span>
                          <span className="text-white font-medium">{pt.blood_group}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">WEEK:</span>
                          <span className="text-white font-medium">Week {pt.pregnancy_week}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">TRIMESTER:</span>
                          <span className="text-white font-medium">{pt.trimester}nd Trimester</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">EDD:</span>
                          <span className="text-white font-medium">
                            {pt.edd_date ? new Date(pt.edd_date).toLocaleDateString() : 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500">PHONE:</span>
                          <span className="text-white font-medium">{pt.phone}</span>
                        </div>
                      </div>

                      {/* High Risk Conditions Badges */}
                      {pt.is_high_risk && pt.high_risk_conditions && pt.high_risk_conditions.length > 0 && (
                        <div className="pt-2">
                          <p className="text-[10px] uppercase font-mono text-neutral-500 mb-1">Risk Factors:</p>
                          <div className="flex flex-wrap gap-1">
                            {pt.high_risk_conditions.map((c) => (
                              <span key={c} className="px-2 py-0.5 bg-neutral-950 border border-neutral-800 text-[10px] text-neutral-300">
                                {c}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="text-[10px] text-neutral-500 font-mono pt-2 border-t border-neutral-800 flex justify-between items-center">
                      <span>Assigned: {new Date(pt.assigned_at).toLocaleDateString()}</span>
                      <span className="text-white group-hover:translate-x-1 transition-transform">
                        &rarr;
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* ============================================================ */
          /* DOCTOR DASHBOARD — OVERVIEW SCREEN                           */
          /* ============================================================ */
          <div className="space-y-8">
            <div className="border-b border-neutral-800 pb-6">
              <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-1">
                Doctor Administrative Overview
              </div>
              <h1 className="text-3xl font-bold text-white tracking-tight">
                Hospital Clinical Metrics
              </h1>
            </div>

            {/* Overview Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-neutral-900 border border-neutral-800 p-8">
                <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-2">
                  Total Nurses
                </div>
                <p className="text-4xl font-extrabold text-white">
                  {doctorData?.totalNurses || 0}
                </p>
                <p className="text-xs text-neutral-500 mt-2 font-mono">
                  Registered clinical nurses
                </p>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 p-8">
                <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-2">
                  Total Patients
                </div>
                <p className="text-4xl font-extrabold text-white">
                  {doctorData?.totalPatients || 0}
                </p>
                <p className="text-xs text-neutral-500 mt-2 font-mono">
                  Active pregnant women profiles
                </p>
              </div>

              <div className="bg-neutral-900 border border-neutral-800 p-8">
                <div className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-2">
                  High Risk Cases
                </div>
                <p className="text-4xl font-extrabold text-white">
                  {doctorData?.totalHighRisk || 0}
                </p>
                <p className="text-xs text-neutral-500 mt-2 font-mono">
                  Requires specialized monitoring
                </p>
              </div>
            </div>

            <div className="bg-neutral-900 border border-neutral-800 p-8">
              <h3 className="text-lg font-bold text-white mb-2">Hospital Operational Status</h3>
              <p className="text-neutral-400 text-sm">
                Nurse assignment engine actively balancing patients across staff (capacity limit: 20 patients per nurse).
              </p>
            </div>
          </div>
        )}
      </main>

      {/* Patient Detail Drawer */}
      <PatientDetailDrawer
        isOpen={Boolean(selectedPatientId)}
        onClose={() => setSelectedPatientId(null)}
        patientId={selectedPatientId}
      />

      {/* Footer */}
      <footer className="text-center text-xs text-neutral-600 font-mono">
        AmmaCare Hospital Management &bull; Phase 2
      </footer>
    </div>
  );
}

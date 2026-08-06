import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import useAuth from '../hooks/useAuth';
import { hospitalLogin, hospitalSignup } from '../services/authService';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const signupSchema = z.object({
  hospital_name: z.string().min(2, 'Hospital Name is required'),
  full_name: z.string().min(2, 'Full Name is required'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['doctor', 'nurse'], { required_error: 'Role is required' }),
});

export default function HospitalAuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [selectedRole, setSelectedRole] = useState('doctor'); // doctor | nurse
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { loginHospitalSuccess } = useAuth();

  const loginForm = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const signupForm = useForm({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      hospital_name: '',
      full_name: '',
      email: '',
      password: '',
      role: 'doctor',
    },
  });

  const handleLoginSubmit = async (data) => {
    setLoading(true);
    try {
      const res = await hospitalLogin(data);
      toast.success('Login successful');
      loginHospitalSuccess(res.data.token, res.data.user);
      navigate('/hospital/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Hospital login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (data) => {
    setLoading(true);
    try {
      const payload = { ...data, role: selectedRole };
      const res = await hospitalSignup(payload);
      toast.success('Hospital staff account created');
      loginHospitalSuccess(res.data.token, res.data.user);
      navigate('/hospital/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Hospital signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-neutral-950 text-white flex flex-col justify-between p-6">
      {/* Top Header */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
          </svg>
          <span className="text-xl font-bold tracking-tight text-white">AmmaCare</span>
        </div>
        <button
          onClick={() => navigate('/portal-selection')}
          className="text-xs uppercase tracking-wider text-neutral-400 hover:text-white transition-colors cursor-pointer"
        >
          &larr; Back to Portals
        </button>
      </header>

      {/* Main Container */}
      <main className="max-w-md w-full mx-auto my-auto py-8">
        <div className="bg-neutral-900 border border-neutral-800 p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-white tracking-tight">Hospital Management</h2>
            <p className="text-neutral-400 text-xs mt-1">
              Clinical access for Doctors and Nurses
            </p>
          </div>

          {/* Role Selector */}
          <div className="mb-6">
            <label className="block text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
              Select Role
            </label>
            <div className="grid grid-cols-2 gap-2 bg-neutral-950 p-1 border border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('doctor');
                  signupForm.setValue('role', 'doctor');
                }}
                className={`py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  selectedRole === 'doctor' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Doctor
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRole('nurse');
                  signupForm.setValue('role', 'nurse');
                }}
                className={`py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  selectedRole === 'nurse' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Nurse
              </button>
            </div>
          </div>

          {/* Toggle Login / Signup */}
          <div className="grid grid-cols-2 bg-neutral-950 p-1 mb-6 border border-neutral-800">
            <button
              type="button"
              onClick={() => setIsLogin(true)}
              className={`py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                isLogin ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setIsLogin(false)}
              className={`py-2 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                !isLogin ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
              }`}
            >
              Sign Up
            </button>
          </div>

          {isLogin ? (
            /* HOSPITAL LOGIN FORM */
            <form onSubmit={loginForm.handleSubmit(handleLoginSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-1">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="doctor@hospital.org"
                  {...loginForm.register('email')}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors"
                />
                {loginForm.formState.errors.email && (
                  <p className="text-rose-400 text-xs mt-1">{loginForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  {...loginForm.register('password')}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors"
                />
                {loginForm.formState.errors.password && (
                  <p className="text-rose-400 text-xs mt-1">{loginForm.formState.errors.password.message}</p>
                )}
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-white hover:bg-neutral-200 text-black font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Authenticating...' : `Login as ${selectedRole.toUpperCase()}`}
                </button>
                <button
                  type="button"
                  onClick={() => setIsLogin(false)}
                  className="w-full py-2.5 bg-transparent border border-neutral-800 text-neutral-400 hover:text-white text-xs font-medium cursor-pointer transition-colors"
                >
                  Register Staff Account
                </button>
              </div>
            </form>
          ) : (
            /* HOSPITAL SIGNUP FORM */
            <form onSubmit={signupForm.handleSubmit(handleSignupSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-1">
                  Hospital Name
                </label>
                <input
                  type="text"
                  placeholder="St. Mary Memorial Hospital"
                  {...signupForm.register('hospital_name')}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors"
                />
                {signupForm.formState.errors.hospital_name && (
                  <p className="text-rose-400 text-xs mt-1">{signupForm.formState.errors.hospital_name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Dr. Sarah Jenkins"
                  {...signupForm.register('full_name')}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors"
                />
                {signupForm.formState.errors.full_name && (
                  <p className="text-rose-400 text-xs mt-1">{signupForm.formState.errors.full_name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-1">
                  Email
                </label>
                <input
                  type="email"
                  placeholder="staff@hospital.org"
                  {...signupForm.register('email')}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors"
                />
                {signupForm.formState.errors.email && (
                  <p className="text-rose-400 text-xs mt-1">{signupForm.formState.errors.email.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-300 uppercase tracking-wider mb-1">
                  Password
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  {...signupForm.register('password')}
                  className="w-full bg-neutral-950 border border-neutral-800 px-3 py-2.5 text-white placeholder-neutral-600 text-sm focus:outline-none focus:border-white transition-colors"
                />
                {signupForm.formState.errors.password && (
                  <p className="text-rose-400 text-xs mt-1">{signupForm.formState.errors.password.message}</p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-white hover:bg-neutral-200 text-black font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Creating Account...' : `Register as ${selectedRole.toUpperCase()}`}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <footer className="text-center text-xs text-neutral-600 font-mono">
        AmmaCare Hospital Auth
      </footer>
    </div>
  );
}

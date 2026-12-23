import React, { useState } from 'react';
import { Wrench, Phone, Lock, ArrowRight, AlertCircle } from 'lucide-react';
import { useTechnicianAuth } from '../context/TechnicianAuthContext';

export const TechnicianLogin: React.FC<{ onBackToHome?: () => void }> = ({ onBackToHome }) => {
  const { login } = useTechnicianAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Please enter your mobile/email and password.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await login(identifier.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Invalid technician credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-[#000000] border-2 border-[#F9C935] items-center justify-center shadow-lg">
            <Wrench className="w-7 h-7 text-[#F9C935]" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-black">
            MTap Field Technician Portal
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Authorized technician terminal for dispatch & repair management
          </p>
        </div>

        {/* Login Form Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-xl space-y-5">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-xs text-red-700 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Technician ID / Mobile / Email
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. 9876543210 or TECH-101"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full pl-10 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-[#F9C935] focus:bg-white transition-all"
                  required
                />
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  placeholder="Enter your security password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-[#F9C935] focus:bg-white transition-all"
                  required
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#F9C935] hover:bg-[#eab308] text-black font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              {loading ? (
                <span>Authenticating Technician...</span>
              ) : (
                <>
                  <span>Sign In to Terminal</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="pt-4 border-t border-slate-100 text-[11px] text-slate-500 text-center">
            Forgot your password? Ask your MTap administrator to reset it.
          </p>
        </div>

        {onBackToHome && (
          <div className="text-center">
            <button
              onClick={onBackToHome}
              className="text-xs font-bold text-slate-600 hover:text-black transition-colors"
            >
              ← Return to MTap Customer Website
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

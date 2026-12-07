import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Database, Server, Layers, RefreshCw } from 'lucide-react';
import axiosInstance from '../api/axiosInstance';

export default function SetupStatusPage() {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHealth = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await axiosInstance.get('/health');
      setHealth(data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to reach backend API. Ensure the backend server is running on port 5000.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const dbConnected = health?.database?.status === 'connected';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-2xl w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Smart Inventory & Business Management System
              </h1>
              <p className="text-sm text-slate-500">Phase 1: Project Setup & Connectivity Check</p>
            </div>
          </div>
          <button
            onClick={fetchHealth}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {loading ? (
            <div className="p-6 text-center text-slate-500 text-sm">Checking backend API status...</div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-700">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm">Backend Connection Error</p>
                <p className="text-sm mt-1">{error}</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center gap-2 text-slate-700 font-medium text-sm">
                  <Server className="w-4 h-4 text-indigo-600" />
                  Backend API Server
                </div>
                <div className="mt-2 flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Online ({health?.environment})
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="flex items-center gap-2 text-slate-700 font-medium text-sm">
                  <Database className="w-4 h-4 text-indigo-600" />
                  MongoDB Atlas
                </div>
                <div
                  className={`mt-2 flex items-center gap-2 font-semibold text-sm ${
                    dbConnected ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {dbConnected ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      Connected ({health?.database?.name})
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4" />
                      Status: {health?.database?.status || 'disconnected'}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 text-sm text-slate-700">
            <p className="font-semibold text-indigo-900">Phase 1 Foundation Ready</p>
            <p className="mt-1 text-slate-600">
              React + Vite + Tailwind CSS frontend, Express REST API, and all 8 Mongoose database models
              are initialized. Once Phase 1 is reviewed, Phase 2 will add Authentication & Role-Based
              Access Control (ADMIN & STAFF).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

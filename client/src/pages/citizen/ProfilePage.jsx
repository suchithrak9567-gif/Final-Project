import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  FileText,
  HelpCircle,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { logout, updateUserProfile } from '../../store/slices/authSlice';
import { ROLES } from '../../utils/constants';

export function ProfilePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [name, setName] = useState(user?.name || '');
  const [area, setArea] = useState(user?.area || '');
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await dispatch(
      updateUserProfile({ name: name.trim(), area: area.trim() || 'City Resident' })
    );
    if (!res.error) {
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Profile Hero Card */}
      <div className="civic-card p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-600 to-sky-400 text-white text-2xl font-bold flex items-center justify-center shadow-md shrink-0">
          {user?.avatarInitials || 'CS'}
        </div>
        <div className="text-center sm:text-left flex-1">
          <h1 className="text-2xl font-bold text-slate-900">{user?.name}</h1>
          <p className="text-sm text-slate-500">{user?.email}</p>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Role: {user?.role?.toUpperCase()}
          </div>
        </div>
      </div>

      {/* Edit Profile & Account Settings */}
      <div className="civic-card p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-blue-600" />
            Account Details &amp; Preferences
          </h2>
          {savedBanner && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
              Profile saved
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Primary Area / Zone
            </label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>

      {/* Quick Navigation List */}
      <div className="civic-card divide-y divide-slate-100">
        {user?.role === ROLES.CITIZEN && (
          <Link
            to="/track-complaints"
            className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
              <FileText className="w-4 h-4 text-blue-600" />
              My Reports
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        )}

        <Link
          to={user?.role === ROLES.CITIZEN ? '/ai-assistant' : '/notifications'}
          className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-slate-800">
            <HelpCircle className="w-4 h-4 text-blue-600" />
            Help &amp; Support
          </span>
          <ChevronRight className="w-4 h-4 text-slate-400" />
        </Link>

        <button
          type="button"
          onClick={() => {
            dispatch(logout());
            navigate('/login');
          }}
          className="w-full p-4 flex items-center justify-between hover:bg-rose-50 transition-colors text-left cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-rose-600">
            <LogOut className="w-4 h-4" />
            Logout
          </span>
          <ChevronRight className="w-4 h-4 text-rose-400" />
        </button>
      </div>
    </div>
  );
}

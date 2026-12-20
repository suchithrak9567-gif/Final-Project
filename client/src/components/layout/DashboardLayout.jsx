import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  ClipboardCheck,
  FilePlus2,
  Home,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { REPORT_STATUSES, ROLES } from '../../utils/constants';
import { Logo } from '../common/Logo';

function SidebarContent({ user, roleLabel, navItems, onLogout, onNavigate }) {
  return (
    <div className="flex flex-col h-full text-slate-200">
      <div className="px-5 pt-5 pb-4 border-b border-white/10 flex items-center justify-between">
        <Link to="/" onClick={onNavigate}>
          <Logo
            light
            size="sm"
            subtitle={user?.role === ROLES.ADMIN ? 'Admin Panel' : null}
          />
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* User Mini Profile Card matching Mockup #2 */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 bg-white/5 rounded-xl p-2.5 border border-white/10">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-sky-400 text-white font-bold flex items-center justify-center text-sm shrink-0">
            {user?.avatarInitials || 'CS'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-sky-300/90 flex items-center gap-1 truncate">
              {user?.role === ROLES.ADMIN && <ShieldCheck className="w-3 h-3 shrink-0" />}
              {roleLabel}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#1D63ED] text-white shadow-md shadow-blue-900/40'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </span>
              {item.badge !== null && item.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${item.badgeColor}`}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Logout Button */}
      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-rose-500/15 hover:text-rose-200 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );
}

export function DashboardLayout() {
  const { user } = useSelector((state) => state.auth);
  const reports = useSelector((state) => state.reports.items);
  const notifications = useSelector((state) => state.notifications.items);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingReviewCount = reports.filter(
    (r) => r.status === REPORT_STATUSES.SUBMITTED || r.status === REPORT_STATUSES.UNDER_REVIEW
  ).length;

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (user?.role === ROLES.ADMIN) {
      navigate(`/admin/review?q=${encodeURIComponent(searchQuery.trim())}`);
    } else if (user?.role === ROLES.OFFICER) {
      navigate(`/officer/dashboard?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate(`/track-complaints?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const roleLabel =
    user?.role === ROLES.ADMIN
      ? 'Admin / Supervisor'
      : user?.role === ROLES.OFFICER
      ? 'Department Officer'
      : 'Citizen';

  const getNavItems = () => {
    if (user?.role === ROLES.ADMIN) {
      return [
        { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        {
          to: '/admin/review',
          label: 'Review & Assign',
          icon: ClipboardCheck,
          badge: pendingReviewCount > 0 ? pendingReviewCount : null,
          badgeColor: 'bg-amber-500 text-white',
        },
        { to: '/admin/ai-workflow', label: 'AI Agents', icon: Workflow },
        { to: '/admin/users', label: 'Users & Depts', icon: Users },
        {
          to: '/notifications',
          label: 'Notifications',
          icon: Bell,
          badge: unreadCount > 0 ? unreadCount : null,
          badgeColor: 'bg-rose-500 text-white',
        },
        { to: '/profile', label: 'Profile', icon: User },
        { to: '/settings', label: 'Settings', icon: Settings },
      ];
    }

    if (user?.role === ROLES.OFFICER) {
      return [
        { to: '/officer/dashboard', label: 'Assigned Issues', icon: ListChecks },
        {
          to: '/notifications',
          label: 'Notifications',
          icon: Bell,
          badge: unreadCount > 0 ? unreadCount : null,
          badgeColor: 'bg-rose-500 text-white',
        },
        { to: '/profile', label: 'Profile', icon: User },
        { to: '/settings', label: 'Settings', icon: Settings },
      ];
    }

    return [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/report-issue', label: 'Report Issue', icon: FilePlus2 },
      { to: '/track-complaints', label: 'Track Complaints', icon: ListChecks },
      { to: '/ai-assistant', label: 'AI Assistant', icon: Bot },
      {
        to: '/notifications',
        label: 'Notifications',
        icon: Bell,
        badge: unreadCount > 0 ? unreadCount : null,
        badgeColor: 'bg-rose-500 text-white',
      },
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/settings', label: 'Settings', icon: Settings },
    ];
  };

  const getMobileBottomItems = () => {
    if (user?.role === ROLES.ADMIN) {
      return [
        { to: '/admin/dashboard', label: 'Dashboard', icon: Home },
        { to: '/admin/review', label: 'Review', icon: ClipboardCheck },
        { to: '/admin/ai-workflow', label: 'AI Flow', icon: Workflow },
        { to: '/profile', label: 'Profile', icon: User },
      ];
    }
    if (user?.role === ROLES.OFFICER) {
      return [
        { to: '/officer/dashboard', label: 'Cases', icon: ListChecks },
        { to: '/notifications', label: 'Alerts', icon: Bell },
        { to: '/profile', label: 'Profile', icon: User },
      ];
    }
    return [
      { to: '/dashboard', label: 'Home', icon: Home },
      { to: '/track-complaints', label: 'Track', icon: ListChecks },
      { to: '/ai-assistant', label: 'AI', icon: Bot },
      { to: '/profile', label: 'Profile', icon: User },
    ];
  };

  const navItems = getNavItems();
  const mobileBottomItems = getMobileBottomItems();

  return (
    <div className="min-h-screen flex bg-[#F4F7FB]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 civic-sidebar-gradient z-30">
        <SidebarContent
          user={user}
          roleLabel={roleLabel}
          navItems={navItems}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[80vw] civic-sidebar-gradient h-full z-10 shadow-2xl">
            <SidebarContent
              user={user}
              roleLabel={roleLabel}
              navItems={navItems}
              onLogout={handleLogout}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search report ID, area, or issue..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/notifications"
              className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </Link>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                {user?.avatarInitials || 'CS'}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-slate-900">{user?.name}</p>
                <p className="text-[11px] text-slate-500">{roleLabel}</p>
              </div>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar matching Mockups #8-#14 */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around z-30 shadow-[0_-4px_12px_rgba(15,23,42,0.05)]">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
                  isActive ? 'text-blue-600' : 'text-slate-500'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

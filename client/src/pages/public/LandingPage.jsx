import React from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Eye,
  Mail,
  MapPin,
  Radar,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { getHomePathForRole } from '../../utils/constants';

export function LandingPage() {
  const { user } = useSelector((state) => state.auth);
  const dashboardPath = user ? getHomePathForRole(user.role) : '/login';

  const features = [
    {
      icon: BrainCircuit,
      title: 'AI-Powered Classification',
      desc: 'Automatically categorizes road damage, garbage, water leakage, and streetlights with suggested priority.',
    },
    {
      icon: Radar,
      title: 'Real-Time Tracking',
      desc: 'Follow every stage from submission and supervisor review to department assignment and resolution.',
    },
    {
      icon: ShieldCheck,
      title: 'Transparent Process',
      desc: 'Mandatory human review ensures AI suggestions are verified before official assignment.',
    },
    {
      icon: Users,
      title: 'Citizen Empowered',
      desc: 'Easy reporting with photo evidence, location details, and clear status history.',
    },
  ];

  const workflowSteps = [
    {
      step: '01',
      title: 'Submit Issue',
      desc: 'Select category, severity, area, and optional image evidence in under a minute.',
    },
    {
      step: '02',
      title: 'AI Triage Suggestion',
      desc: 'AI summarizes the report and recommends category, priority, and department.',
    },
    {
      step: '03',
      title: 'Human Supervisor Review',
      desc: 'An authorized Admin/Supervisor approves, edits, or rejects before assignment.',
    },
    {
      step: '04',
      title: 'Officer Resolution',
      desc: 'Department officer resolves the issue and logs transparent progress updates.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900 flex flex-col">
      {/* Hero + Navbar matching Mockup #1 */}
      <header id="home" className="civic-hero-gradient text-white relative overflow-hidden">
        {/* Decorative subtle grid & skyline silhouette */}
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(148,163,184,0.4) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />

        {/* Top Navbar */}
        <nav className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link to="/">
            <Logo light size="md" />
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-blue-100">
            <a href="#home" className="hover:text-white transition-colors">
              Home
            </a>
            <a href="#about" className="hover:text-white transition-colors">
              About
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#contact" className="hover:text-white transition-colors">
              Contact
            </a>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={dashboardPath}
                className="px-4 py-2 rounded-xl bg-[#1D63ED] hover:bg-blue-500 text-white text-sm font-semibold shadow-lg shadow-blue-900/40 transition-all inline-flex items-center gap-2"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-white/90 hover:text-white hover:bg-white/10 transition-all"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-sm font-semibold shadow-sm transition-all"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </nav>

        {/* Hero Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200 backdrop-blur-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Autonomous Civic Issue Intelligence &amp; Resolution Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1]">
              Smarter City.
              <br />
              <span className="text-sky-300">Better Tomorrow.</span>
            </h1>

            <p className="text-base sm:text-lg text-blue-100/90 max-w-xl leading-relaxed">
              Report civic issues, track solutions and help build a cleaner, safer city with AI —
              backed by transparent human supervisor review and verified municipal routing.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? '/report-issue' : '/login'}
                className="px-6 py-3.5 rounded-xl bg-[#1D63ED] hover:bg-blue-500 text-white font-semibold text-sm sm:text-base shadow-lg shadow-blue-950/50 transition-all inline-flex items-center gap-2"
              >
                Report Issue
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#about"
                className="px-6 py-3.5 rounded-xl bg-white text-slate-900 hover:bg-blue-50 font-semibold text-sm sm:text-base shadow-sm transition-all"
              >
                Learn More
              </a>
            </div>
          </div>

          {/* Glowing City Pin Illustration Card matching Mockup #1 */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-md rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md p-6 shadow-2xl">
              <div className="flex flex-col items-center text-center py-4">
                <div className="w-24 h-24 rounded-full bg-blue-500/25 border border-sky-300/40 flex items-center justify-center shadow-[0_0_50px_rgba(56,189,248,0.45)] mb-5">
                  <div className="w-16 h-16 rounded-full bg-[#1D63ED] flex items-center justify-center text-white shadow-lg">
                    <MapPin className="w-8 h-8" />
                  </div>
                </div>
                <p className="text-sm font-semibold text-sky-200 uppercase tracking-wider">
                  Smart Urban Triage Active
                </p>
                <h3 className="text-xl font-bold text-white mt-1">
                  4 Core Civic Categories
                </h3>
                <div className="grid grid-cols-2 gap-2.5 w-full mt-5 text-left">
                  {['Road Damage', 'Garbage', 'Water Leakage', 'Streetlight'].map((cat) => (
                    <div
                      key={cat}
                      className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-xs font-medium text-blue-50 flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      {cat}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* 4-Card Feature Strip matching Mockup #1 */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20 w-full">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="civic-card p-6 flex flex-col items-center text-center hover:-translate-y-0.5 transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* About & Human-in-the-Loop Governance Section */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            End-to-End Accountability
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">
            AI Assists. Humans Decide.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-3">
            Every AI classification, priority score, and department suggestion passes through an
            authorized supervisor review gate before official assignment.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {workflowSteps.map((w) => (
            <div key={w.step} className="civic-card p-6 relative">
              <span className="text-xs font-extrabold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-lg">
                Step {w.step}
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-4">{w.title}</h3>
              <p className="text-sm text-slate-500 mt-2 leading-relaxed">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Account Access CTA Banner */}
      <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 w-full">
        <div className="civic-card p-8 sm:p-10 bg-gradient-to-r from-[#0B1937] to-[#173570] text-white border-0 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-sky-300 text-xs font-semibold uppercase tracking-wider">
              <Eye className="w-4 h-4" />
              Live Civic Issue Portal
            </div>
            <h3 className="text-2xl font-bold">
              Report Civic Issues &amp; Track Verified Resolutions
            </h3>
            <p className="text-sm text-blue-100/90">
              Sign in to your Citizen, Department Officer, or Admin account, or create a new
              resident account to submit and track live issues.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/login"
              className="px-5 py-3 rounded-xl bg-white text-slate-900 hover:bg-blue-50 text-sm font-semibold transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-5 py-3 rounded-xl bg-[#1D63ED] hover:bg-blue-500 text-white text-sm font-semibold transition-colors"
            >
              Create Citizen Account
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Logo light={false} size="sm" />
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              support@civicsense.ai
            </span>
            <span>Together for a cleaner, safer &amp; smarter city.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

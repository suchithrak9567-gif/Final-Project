import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bot, Send, Sparkles, User } from 'lucide-react';

const QUICK_PROMPTS = [
  'How to report a water leakage?',
  'Check status of my latest report',
  'What categories are supported?',
  'How does supervisor review work?',
];

export function AiAssistantPage() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const reports = useSelector((state) => state.reports.items);
  const myReports = reports.filter((r) => r.reporterId === user?.id);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: 'Hello! I am the CivicSense Assistant. Ask me anything about reporting civic issues, checking complaint statuses, or how our human-reviewed AI triage works.',
      actions: [
        { label: 'Report Now', to: '/report-issue' },
        { label: 'Check Status', to: '/track-complaints' },
      ],
    },
  ]);

  const buildReply = (question) => {
    const q = question.toLowerCase();

    if (q.includes('water') || q.includes('report') || q.includes('how to')) {
      return {
        text: 'You can report a water leakage (or road damage, garbage, or streetlight issue) by:\n1. Clicking on "Report Issue"\n2. Selecting "Water Leakage" and severity level\n3. Adding a photo (optional) and area/address\n\nWould you like me to open the report wizard?',
        actions: [
          { label: 'Report Now', to: '/report-issue' },
          { label: 'Check Status', to: '/track-complaints' },
        ],
      };
    }

    if (q.includes('status') || q.includes('latest') || q.includes('track')) {
      const latest = myReports[0];
      if (!latest) {
        return {
          text: 'You currently have no submitted reports. Click "Report Now" to submit your first civic issue.',
          actions: [{ label: 'Report Now', to: '/report-issue' }],
        };
      }
      return {
        text: `Your latest report #${latest.id} ("${latest.title}" in ${latest.area}) is currently "${latest.status}". Priority: ${latest.priority}.`,
        actions: [{ label: 'Open Tracking Timeline', to: `/track-complaints?id=${latest.id}` }],
      };
    }

    if (q.includes('categor')) {
      return {
        text: 'CivicSense currently supports 4 core categories in the initial platform:\n• Road Damage (Public Works & Roads)\n• Garbage (Municipal Sanitation)\n• Water Leakage (Water Supply & Drainage)\n• Streetlight (Electricity & Streetlights)',
        actions: [{ label: 'Submit a Report', to: '/report-issue' }],
      };
    }

    if (q.includes('review') || q.includes('human') || q.includes('supervisor')) {
      return {
        text: 'Every AI classification, priority, and department suggestion is strictly treated as a recommendation. An authorized Admin/Supervisor reviews and approves, edits, or rejects it before official assignment.',
        actions: [{ label: 'View My Reports', to: '/track-complaints' }],
      };
    }

    return {
      text: 'I can help you submit a civic complaint, check your report status, or explain the AI triage and human review workflow. Try one of the quick options below!',
      actions: [
        { label: 'Report Now', to: '/report-issue' },
        { label: 'Check Status', to: '/track-complaints' },
      ],
    };
  };

  const sendMessage = (textToSend) => {
    const clean = textToSend.trim();
    if (!clean) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: clean,
    };

    const reply = buildReply(clean);
    const botMsg = {
      id: Date.now() + 1,
      sender: 'bot',
      text: reply.text,
      actions: reply.actions,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  return (
    <div className="max-w-4xl mx-auto civic-card overflow-hidden flex flex-col h-[calc(100vh-11rem)] min-h-[500px]">
      {/* Assistant Header matching Mockup #5 */}
      <div className="px-6 py-4 border-b border-slate-100 bg-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-900">CivicSense Assistant</h1>
            <p className="text-xs text-slate-500">Ask anything about civic services &amp; tracking</p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-1 rounded-full">
          <Sparkles className="w-3.5 h-3.5" />
          Guided Help
        </span>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-4 bg-[#F8FAFD]">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-2xs ${
                  isUser
                    ? 'bg-[#1D63ED] text-white rounded-tr-xs'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-xs'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>
                {msg.actions && msg.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3 pt-2.5 border-t border-slate-100">
                    {msg.actions.map((act) => (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => navigate(act.to)}
                        className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Prompts & Input Bar */}
      <div className="p-4 bg-white border-t border-slate-200 space-y-3">
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-xs font-medium text-slate-600 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          <button
            type="submit"
            className="p-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white transition-colors cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

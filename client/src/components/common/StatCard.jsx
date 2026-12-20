export function StatCard({ icon: Icon, value, label, iconBg = 'bg-blue-50 text-blue-600', trend = null }) {
  return (
    <div className="civic-card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-slate-900 tracking-tight">{value}</span>
          {trend && <span className="text-xs font-medium text-emerald-600">{trend}</span>}
        </div>
        <p className="text-sm font-medium text-slate-500 truncate">{label}</p>
      </div>
    </div>
  );
}

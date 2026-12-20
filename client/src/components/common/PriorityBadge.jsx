export function PriorityBadge({ priority }) {
  const normalized = (priority || 'Medium').toLowerCase();
  const styleMap = {
    high: 'bg-rose-50 text-rose-700 border-rose-200',
    medium: 'bg-amber-50 text-amber-700 border-amber-200',
    low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
        styleMap[normalized] || styleMap.medium
      }`}
    >
      {priority || 'Medium'} Priority
    </span>
  );
}

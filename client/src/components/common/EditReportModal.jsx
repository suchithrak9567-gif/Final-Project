import React, { useState } from 'react';
import { MapPin, Pencil, X } from 'lucide-react';
import { searchAddressOnMap } from '../../services/geocodingService';
import {
  DEPARTMENTS,
  ISSUE_CATEGORIES,
  PRIORITIES,
  ROLES,
  SEVERITY_LEVELS,
} from '../../utils/constants';

export function EditReportModal({
  report,
  role = ROLES.CITIZEN,
  officers = [],
  onClose,
  onSave,
}) {
  const [title, setTitle] = useState(report.title || '');
  const [category, setCategory] = useState(report.category || 'road_damage');
  const [severity, setSeverity] = useState(report.severity || 'medium');
  const [area, setArea] = useState(report.area || '');
  const [address, setAddress] = useState(report.address || '');
  const [coordinates, setCoordinates] = useState(
    report.coordinates || { lat: 12.9716, lng: 77.5946 }
  );
  const [locating, setLocating] = useState(false);
  const [description, setDescription] = useState(report.description || '');
  const [priority, setPriority] = useState(report.priority || 'Medium');
  const [assignedDepartmentId, setAssignedDepartmentId] = useState(
    report.assignedDepartmentId || ''
  );
  const [assignedOfficerId, setAssignedOfficerId] = useState(
    report.assignedOfficerId || ''
  );
  const [editSummary, setEditSummary] = useState('');
  const [error, setError] = useState('');

  const isAdmin = role === ROLES.ADMIN;
  const deptOfficers = officers.filter((o) => o.departmentId === assignedDepartmentId);
  const selectableOfficers = deptOfficers.length > 0 ? deptOfficers : officers;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (title.trim().length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (description.trim().length < 15) {
      setError('Description must be at least 15 characters.');
      return;
    }
    if (area.trim().length < 2 || address.trim().length < 4) {
      setError('Area and address are required.');
      return;
    }

    const updates = {
      title: title.trim(),
      category,
      severity,
      area: area.trim(),
      address: address.trim(),
      coordinates,
      description: description.trim(),
    };

    if (isAdmin) {
      updates.priority = priority;
      if (assignedDepartmentId) {
        updates.assignedDepartmentId = assignedDepartmentId;
      }
      if (assignedOfficerId) {
        const officer = officers.find((o) => o.id === assignedOfficerId);
        updates.assignedOfficerId = assignedOfficerId;
        updates.assignedOfficerName = officer?.name || report.assignedOfficerName;
      }
    }

    onSave(updates, editSummary.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="civic-card w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Edit Report #{report.id}
              </h2>
              <p className="text-xs text-slate-500">
                Updates will be visible across Citizen, Admin, and Department Officer views
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Issue Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Severity
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
              >
                {SEVERITY_LEVELS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={assignedDepartmentId}
                  onChange={(e) => {
                    const deptId = e.target.value;
                    setAssignedDepartmentId(deptId);
                    const off = officers.find((o) => o.departmentId === deptId);
                    if (off) setAssignedOfficerId(off.id);
                  }}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="">Unassigned</option>
                  {DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Officer
                </label>
                <select
                  value={assignedOfficerId}
                  onChange={(e) => setAssignedOfficerId(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                >
                  <option value="">Unassigned</option>
                  {selectableOfficers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Area / Locality
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Address / Landmark
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-sm rounded-xl border border-slate-200"
                />
                <button
                  type="button"
                  disabled={locating}
                  onClick={async () => {
                    setLocating(true);
                    try {
                      const res = await searchAddressOnMap(`${address}, ${area}`);
                      if (res[0]) {
                        setCoordinates({ lat: res[0].lat, lng: res[0].lng });
                      }
                    } catch {
                      // keep existing coords
                    } finally {
                      setLocating(false);
                    }
                  }}
                  title="Sync map coordinates from address"
                  className="px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {locating ? '...' : 'Pin'}
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Edit Summary Note (Optional)
            </label>
            <input
              type="text"
              value={editSummary}
              onChange={(e) => setEditSummary(e.target.value)}
              placeholder="e.g., Corrected street landmark and severity details"
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

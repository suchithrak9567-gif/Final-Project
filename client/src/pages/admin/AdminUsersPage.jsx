import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Building2, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { createOfficerAccount } from '../../store/slices/authSlice';
import { DEPARTMENTS, ISSUE_CATEGORIES } from '../../utils/constants';

export function AdminUsersPage() {
  const dispatch = useDispatch();
  const { users, departments } = useSelector((state) => state.auth);
  const deptList = departments.length > 0 ? departments : DEPARTMENTS;

  const [showAddOfficer, setShowAddOfficer] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [departmentId, setDepartmentId] = useState('dept_pwd');
  const [area, setArea] = useState('');
  const [msg, setMsg] = useState('');

  const handleCreateOfficer = async (e) => {
    e.preventDefault();
    setMsg('');
    const res = await dispatch(
      createOfficerAccount({ name, email, password, departmentId, area })
    );
    if (res.error) {
      setMsg(res.payload || 'Failed to create officer.');
      return;
    }
    setName('');
    setEmail('');
    setPassword('');
    setArea('');
    setShowAddOfficer(false);
    setMsg('Department officer account created.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Users &amp; Departments
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live MongoDB accounts and municipal department routing configuration
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddOfficer((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Add Department Officer
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800">
          {msg}
        </div>
      )}

      {showAddOfficer && (
        <form
          onSubmit={handleCreateOfficer}
          className="civic-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Officer Full Name"
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="officer@civicsense.gov"
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Temporary Password (min 6 chars)"
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200"
          />
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200 bg-white"
          >
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Assigned Zone (e.g., Central Zone)"
            className="px-3.5 py-2 text-sm rounded-xl border border-slate-200"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            Create Officer
          </button>
        </form>
      )}

      {/* Departments Grid */}
      <div className="civic-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-4 h-4 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">Active Municipal Departments</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {deptList.map((dept) => {
            const deptKey = dept.code || dept.id;
            const catNames = (dept.supportedCategories || [])
              .map((cid) => ISSUE_CATEGORIES.find((c) => c.id === cid)?.label || cid)
              .join(', ');
            return (
              <div
                key={deptKey}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full">
                    {dept.shortName}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700">Active</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{dept.name}</h3>
                <p className="text-xs text-slate-500">Handles: {catNames}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Users Table */}
      <div className="civic-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">Platform Accounts</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2.5 font-semibold">Name</th>
                <th className="pb-2.5 font-semibold">Email</th>
                <th className="pb-2.5 font-semibold">Role</th>
                <th className="pb-2.5 font-semibold">Department / Zone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const dept = DEPARTMENTS.find((d) => d.id === u.departmentId);
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 font-semibold text-slate-900">{u.name}</td>
                    <td className="py-3 pr-3 text-slate-600">{u.email}</td>
                    <td className="py-3 pr-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold uppercase text-[11px]">
                        <ShieldCheck className="w-3 h-3" />
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 text-slate-600">
                      {dept ? dept.name : u.area || 'Citizen'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

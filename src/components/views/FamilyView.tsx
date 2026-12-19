import React from 'react';
import { Check, UserCheck } from 'lucide-react';
import { ROLE_LABELS, useSmartHome } from '../../store/smartHomeStore';

export const FamilyView: React.FC = () => {
  const { familyMembers, activeMember, switchMember, activityLog } = useSmartHome();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-slate-400 mb-1">Role-Based Access · Profiles · Activity History</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
          Family & Access Control
        </h1>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {familyMembers.map((member) => {
          const isCurrent = member.id === activeMember.id;
          return (
            <div
              key={member.id}
              className={`bg-[#0c1424] border rounded-xl p-6 flex flex-col justify-between gap-5 ${
                isCurrent ? 'border-cyan-400/60' : 'border-slate-800/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-display text-sm font-semibold text-cyan-300">
                    {member.initials}
                  </div>
                  <span className="text-xs text-slate-400">{ROLE_LABELS[member.role]}</span>
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold text-white">{member.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{member.title} · {member.email}</p>

                <div className="mt-4 pt-4 border-t border-slate-800 space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Floors</span>
                    <span className="capitalize">{member.allowedFloors.join(', ')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Security Controls</span>
                    <span>{member.canManageSecurity ? 'Full' : 'Restricted'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Automation Rules</span>
                    <span>{member.canManageAutomation ? 'Allowed' : 'Read-only'}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => switchMember(member.id)}
                disabled={isCurrent}
                className={`w-full flex items-center justify-center gap-2 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
                  isCurrent
                    ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200 cursor-default'
                    : 'bg-[#080f1e] border-slate-700 text-slate-200 hover:border-cyan-400 cursor-pointer'
                }`}
              >
                {isCurrent ? <Check className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                {isCurrent ? 'Active Profile' : 'Switch to Profile'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Full Activity Log */}
      <div className="bg-[#0c1424] border border-slate-800/80 rounded-xl p-6">
        <h2 className="font-display text-lg font-semibold text-white mb-4">Audit Activity History</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Time</th>
                <th className="py-2.5 pr-4 font-medium">User</th>
                <th className="py-2.5 pr-4 font-medium">Role</th>
                <th className="py-2.5 pr-4 font-medium">Action</th>
                <th className="py-2.5 font-medium">Target</th>
              </tr>
            </thead>
            <tbody>
              {activityLog.map((item) => (
                <tr key={item.id} className="border-b border-slate-800/50 last:border-0 text-slate-300">
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-400 tabular-nums">{item.timestamp}</td>
                  <td className="py-2.5 pr-4 text-white">{item.actor}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-400 capitalize">{item.role}</td>
                  <td className="py-2.5 pr-4">{item.action}</td>
                  <td className="py-2.5">{item.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

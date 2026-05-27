import React from 'react';
import { Users } from 'lucide-react';

interface GroupMember {
  pk: number;
  displayName: string;
  jid: string;
  isAdmin: boolean;
  isActive: boolean;
}

interface GroupMembersPanelProps {
  members: GroupMember[];
  groupName: string;
}

export const GroupMembersPanel: React.FC<GroupMembersPanelProps> = ({ members, groupName }) => {
  return (
    <div className="flex flex-col h-full bg-wa-panel text-wa-text-primary border-l border-wa-border w-[340px] md:w-[380px] shrink-0 overflow-y-auto transition-colors duration-200">
      {/* Header */}
      <div className="flex items-center gap-2.5 p-4 border-b border-wa-border bg-wa-header shrink-0">
        <Users className="w-5.5 h-5.5 text-emerald-500" />
        <div>
          <h2 className="font-bold text-base text-wa-text-primary">Membros do Grupo</h2>
          <p className="text-xs text-wa-text-secondary truncate max-w-[240px]" title={groupName}>{groupName}</p>
        </div>
      </div>

      {/* Members count indicator */}
      <div className="p-3 bg-wa-bg border-b border-wa-border text-xs text-wa-text-secondary font-semibold flex justify-between shrink-0">
        <span>INTEGRANTES REGISTRADOS</span>
        <span className="text-emerald-500 font-bold">{members.length} membros</span>
      </div>

      {/* Scrollable list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {members.length === 0 ? (
          <div className="text-center text-wa-text-secondary py-10 text-sm">
            Nenhum membro registrado no BD para este grupo.
          </div>
        ) : (
          members.map(m => {
            const initials = m.displayName.slice(0, 2).toUpperCase();
            return (
              <div 
                key={m.pk} 
                className={`p-2.5 rounded-lg border flex gap-2.5 items-center bg-wa-bg/30 text-sm transition ${
                  m.isActive ? 'border-wa-border' : 'border-rose-500/30 bg-rose-500/5 opacity-70'
                }`}
              >
                {/* Initials Avatar */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shrink-0 select-none ${
                  m.isAdmin 
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/20' 
                    : 'bg-wa-input-bg text-wa-text-primary border border-wa-border'
                }`}>
                  {initials || 'U'}
                </div>

                {/* Info details */}
                <div className="flex-1 min-w-0 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-wa-text-primary text-sm truncate pr-2" title={m.displayName}>
                      {m.displayName}
                    </span>
                    <div className="flex gap-1 shrink-0">
                      {m.isAdmin && (
                        <span className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-bold px-1.5 py-0.5 rounded-[3px] text-[10px]">
                          Adm
                        </span>
                      )}
                      {!m.isActive && (
                        <span className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 font-bold px-1.5 py-0.5 rounded-[3px] text-[10px]">
                          Saiu
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="font-mono text-xs text-wa-text-secondary truncate" title={m.jid || ''}>
                    {m.jid || '[Nenhum JID]'}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

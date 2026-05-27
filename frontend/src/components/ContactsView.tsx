import React, { useState } from 'react';
import type { Contact } from '../types';
import { Users, Search, Phone, Fingerprint } from 'lucide-react';

interface ContactsViewProps {
  contacts: Contact[];
}

export const ContactsView: React.FC<ContactsViewProps> = ({ contacts }) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredContacts = contacts.filter(c => 
    c.fullname.toLowerCase().includes(searchQuery.toLowerCase()) || 
    c.phone.includes(searchQuery) ||
    c.whatsappId.includes(searchQuery)
  );

  return (
    <div className="flex-1 bg-wa-bg text-wa-text-primary flex flex-col h-full overflow-hidden transition-colors duration-200">
      {/* Header */}
      <div className="p-6 border-b border-wa-border shrink-0">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-8 h-8 text-emerald-500" />
          <div>
            <h1 className="text-2xl font-bold text-wa-text-primary">Agenda de Contatos Recuperada</h1>
            <p className="text-sm text-wa-text-secondary">Total de contatos recuperados no banco Contacts_anon.sqlite: {contacts.length}</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-md">
          <input 
            type="text" 
            placeholder="Buscar por nome, telefone ou ID de whatsapp..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-wa-input-bg border border-wa-border rounded-lg pl-10 pr-4 py-2.5 text-sm text-wa-text-primary focus:outline-none focus:border-emerald-500 placeholder-wa-text-secondary"
          />
          <Search className="absolute left-3 top-3.5 w-4.5 h-4.5 text-wa-text-secondary" />
        </div>
      </div>

      {/* Grid of contacts */}
      <div className="flex-1 overflow-y-auto p-6">
        {filteredContacts.length === 0 ? (
          <div className="text-center text-wa-text-secondary py-12 text-base">
            Nenhum contato encontrado com essa busca.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredContacts.map(c => {
              const initials = c.fullname.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
              return (
                <div key={c.pk} className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-sm flex gap-3 hover:border-wa-text-secondary/30 transition">
                  {/* Initials Avatar */}
                  <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-base shrink-0">
                    {initials || 'WA'}
                  </div>
                  
                  {/* Details */}
                  <div className="space-y-1 overflow-hidden flex-1">
                    <h3 className="font-bold text-wa-text-primary text-base truncate" title={c.fullname}>{c.fullname}</h3>
                    {c.nickname && (
                      <p className="text-xs text-wa-text-secondary">Apelido: {c.nickname}</p>
                    )}
                    
                    <div className="flex items-center gap-1.5 text-sm text-wa-text-secondary">
                      <Phone className="w-4 h-4 text-emerald-500" />
                      <span>{c.phone || '[Sem telefone]'}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-sm text-wa-text-secondary">
                      <Fingerprint className="w-4 h-4 text-sky-500" />
                      <span className="font-mono text-xs" title={c.whatsappId}>ID: {c.whatsappId || '[Sem ID]'}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

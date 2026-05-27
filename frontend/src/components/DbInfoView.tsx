import { useState } from 'react';
import type { DbInfo } from '../types';
import { Database, HardDrive, Layers, FileText, Search, CheckCircle2 } from 'lucide-react';

interface DbInfoViewProps {
  dbInfo: DbInfo | null;
}

export function DbInfoView({ dbInfo }: DbInfoViewProps) {
  const [chatTableSearch, setChatTableSearch] = useState('');
  const [contactsTableSearch, setContactsTableSearch] = useState('');

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!dbInfo) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-wa-bg text-wa-text-secondary">
        <Database className="w-12 h-12 text-wa-text-secondary animate-pulse mb-3" />
        <p className="text-xs">Carregando informações do banco de dados forense...</p>
      </div>
    );
  }

  const filteredChatTables = dbInfo.chatDb.tables.filter(t => 
    t.name.toLowerCase().includes(chatTableSearch.toLowerCase())
  );

  const filteredContactsTables = dbInfo.contactsDb.tables.filter(t => 
    t.name.toLowerCase().includes(contactsTableSearch.toLowerCase())
  );

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-wa-bg">
      {/* Page Header */}
      <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold px-2 py-0.5 rounded">
              Status: Ativo
            </span>
            <span className="bg-wa-input-bg text-wa-text-primary border border-wa-border text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              SQLite3 Engine
            </span>
          </div>
          <h2 className="text-xl font-bold text-wa-text-primary flex items-center gap-2">
            <Database className="w-5.5 h-5.5 text-emerald-500" />
            Estrutura de Bancos de Dados (BD Info)
          </h2>
          <p className="text-sm text-wa-text-secondary">
            Metadados e contagem de registros físicos recuperados nos arquivos SQLite anonimizados do WhatsApp iOS.
          </p>
        </div>
        
        <div className="bg-wa-panel border border-wa-border px-4 py-3 rounded-lg text-sm space-y-1.5 min-w-[240px]">
          <span className="text-wa-text-secondary font-bold block text-xs uppercase tracking-wider">Caminho da Extração</span>
          <span className="font-mono text-wa-text-primary text-xs break-all block">/resources/*.sqlite</span>
        </div>
      </div>

      {/* Grid of databases */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Chat Database (ChatStorage_anon.sqlite) */}
        <div className="bg-wa-panel rounded-xl border border-wa-border shadow-lg overflow-hidden flex flex-col transition-colors">
          {/* Card Title */}
          <div className="bg-wa-header p-4 border-b border-wa-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-500/10 dark:bg-emerald-950/60 rounded-lg border border-emerald-500/20 dark:border-emerald-900/60 text-emerald-600 dark:text-emerald-400">
                <HardDrive className="w-5.5 h-5.5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-wa-text-primary uppercase tracking-wide">
                  {dbInfo.chatDb.filename}
                </h3>
                <p className="text-xs text-wa-text-secondary">Banco de Dados Principal (Conversas/Mensagens)</p>
              </div>
            </div>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-mono font-bold bg-emerald-500/10 dark:bg-emerald-950/40 border border-emerald-500/20 dark:border-emerald-900/60 px-2 py-0.5 rounded">
              {formatFileSize(dbInfo.chatDb.sizeBytes)}
            </span>
          </div>

          {/* Database Specs */}
          <div className="grid grid-cols-2 gap-2 p-3 bg-wa-bg/30 border-b border-wa-border text-sm">
            <div className="bg-wa-card-bg/40 p-2.5 rounded-lg border border-wa-card-border flex items-center justify-between">
              <span className="text-wa-text-secondary text-xs">Tabelas Totais</span>
              <strong className="text-wa-text-primary font-bold font-mono text-sm">{dbInfo.chatDb.tablesCount}</strong>
            </div>
            <div className="bg-wa-card-bg/40 p-2.5 rounded-lg border border-wa-card-border flex items-center justify-between">
              <span className="text-wa-text-secondary text-xs">Total Mensagens</span>
              <strong className="text-emerald-655 dark:text-emerald-400 font-black font-mono text-sm">
                {dbInfo.chatDb.tables.find(t => t.name === 'ZWAMESSAGE')?.rows.toLocaleString() || 'N/A'}
              </strong>
            </div>
          </div>

          {/* Table list */}
          <div className="p-4 flex flex-col flex-1 min-h-[350px]">
            <div className="relative mb-3">
              <input 
                type="text" 
                placeholder="Pesquisar tabelas em ChatStorage..." 
                value={chatTableSearch}
                onChange={(e) => setChatTableSearch(e.target.value)}
                className="w-full bg-wa-input-bg border border-wa-border rounded-lg pl-9 pr-4 py-2 text-sm text-wa-text-primary focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-wa-text-secondary"
              />
              <Search className="absolute left-3 top-3 w-4 h-4 text-wa-text-secondary" />
            </div>

            <div className="flex-1 overflow-y-auto border border-wa-border rounded-lg max-h-[320px] bg-wa-bg/40">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-wa-header text-wa-text-secondary font-bold border-b border-wa-border text-xs">
                    <th className="p-2.5 pl-3">Nome da Tabela</th>
                    <th className="p-2.5 text-right pr-3">Registros (Linhas)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wa-border/50 font-mono text-xs">
                  {filteredChatTables.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="p-4 text-center text-wa-text-secondary italic">
                        Nenhuma tabela encontrada
                      </td>
                    </tr>
                  ) : (
                    filteredChatTables.map((t) => {
                      const isHighRow = t.rows > 1000;
                      return (
                        <tr key={t.name} className="hover:bg-wa-hover-tile transition">
                          <td className="p-2.5 pl-3 text-wa-text-primary flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-wa-text-secondary" />
                            {t.name}
                          </td>
                          <td className="p-2.5 text-right pr-3 font-semibold">
                            <span className={isHighRow ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 dark:bg-emerald-950/20 border border-emerald-500/20 dark:border-emerald-900/40 px-1.5 py-0.5 rounded' : 'text-wa-text-secondary'}>
                              {t.rows.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Contacts Database (Contacts_anon.sqlite) */}
        <div className="bg-wa-panel rounded-xl border border-wa-border shadow-lg overflow-hidden flex flex-col transition-colors">
          {/* Card Title */}
          <div className="bg-wa-header p-4 border-b border-wa-border flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-sky-500/10 dark:bg-sky-950/60 rounded-lg border border-sky-500/20 dark:border-sky-900/60 text-sky-600 dark:text-sky-400">
                <HardDrive className="w-5.5 h-5.5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-wa-text-primary uppercase tracking-wide">
                  {dbInfo.contactsDb.filename}
                </h3>
                <p className="text-xs text-wa-text-secondary">Agenda de Contatos (Address Book Forensics)</p>
              </div>
            </div>
            <span className="text-xs text-sky-600 dark:text-sky-400 font-mono font-bold bg-sky-500/10 dark:bg-sky-950/40 border border-sky-500/20 dark:border-sky-900/60 px-2 py-0.5 rounded">
              {formatFileSize(dbInfo.contactsDb.sizeBytes)}
            </span>
          </div>

          {/* Database Specs */}
          <div className="grid grid-cols-2 gap-2 p-3 bg-wa-bg/30 border-b border-wa-border text-sm">
            <div className="bg-wa-card-bg/40 p-2.5 rounded-lg border border-wa-card-border flex items-center justify-between">
              <span className="text-wa-text-secondary text-xs">Tabelas Totais</span>
              <strong className="text-wa-text-primary font-bold font-mono text-sm">{dbInfo.contactsDb.tablesCount}</strong>
            </div>
            <div className="bg-wa-card-bg/40 p-2.5 rounded-lg border border-wa-card-border flex items-center justify-between">
              <span className="text-wa-text-secondary text-xs">Contatos Mapeados</span>
              <strong className="text-sky-600 dark:text-sky-400 font-black font-mono text-sm">
                {dbInfo.contactsDb.tables.find(t => t.name === 'ZWACONTACT')?.rows.toLocaleString() || 'N/A'}
              </strong>
            </div>
          </div>

          {/* Table list */}
          <div className="p-4 flex flex-col flex-1 min-h-[350px]">
            <div className="relative mb-3">
              <input 
                type="text" 
                placeholder="Pesquisar tabelas em Contacts..." 
                value={contactsTableSearch}
                onChange={(e) => setContactsTableSearch(e.target.value)}
                className="w-full bg-wa-input-bg border border-wa-border rounded-lg pl-9 pr-4 py-2 text-sm text-wa-text-primary focus:outline-none focus:ring-1 focus:ring-sky-500 placeholder-wa-text-secondary"
              />
              <Search className="absolute left-3 top-3 w-4 h-4 text-wa-text-secondary" />
            </div>

            <div className="flex-1 overflow-y-auto border border-wa-border rounded-lg max-h-[320px] bg-wa-bg/40">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-wa-header text-wa-text-secondary font-bold border-b border-wa-border text-xs">
                    <th className="p-2.5 pl-3">Nome da Tabela</th>
                    <th className="p-2.5 text-right pr-3">Registros (Linhas)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-wa-border/50 font-mono text-xs">
                  {filteredContactsTables.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="p-4 text-center text-wa-text-secondary italic">
                        Nenhuma tabela encontrada
                      </td>
                    </tr>
                  ) : (
                    filteredContactsTables.map((t) => {
                      const isHighRow = t.rows > 100;
                      return (
                        <tr key={t.name} className="hover:bg-wa-hover-tile transition">
                          <td className="p-2.5 pl-3 text-wa-text-primary flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-wa-text-secondary" />
                            {t.name}
                          </td>
                          <td className="p-2.5 text-right pr-3 font-semibold">
                            <span className={isHighRow ? 'text-sky-600 dark:text-sky-400 bg-sky-500/10 dark:bg-sky-950/20 border border-sky-500/20 dark:border-sky-900/40 px-1.5 py-0.5 rounded' : 'text-wa-text-secondary'}>
                              {t.rows.toLocaleString()}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Database relationship description / tutorial */}
      <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border text-sm flex gap-3.5 transition-colors">
        <div className="text-emerald-500 shrink-0">
          <FileText className="w-5.5 h-5.5" />
        </div>
        <div className="space-y-1.5 text-wa-text-primary">
          <h4 className="font-bold text-base text-wa-text-primary">Relações Importantes para Perícia Digital:</h4>
          <ul className="list-disc pl-4 space-y-1 text-wa-text-secondary text-sm">
            <li>
              A tabela <strong className="text-wa-text-primary">ZWAMESSAGE</strong> guarda o corpo do texto (<code className="text-xs text-wa-text-primary">ZTEXT</code>), tipo de mensagem (<code className="text-xs text-wa-text-primary">ZMESSAGETYPE</code>) e o identificador do chat (<code className="text-xs text-wa-text-primary">ZCHATSESSION</code>).
            </li>
            <li>
              A tabela <strong className="text-wa-text-primary">ZWAMEDIAITEM</strong> contém metadados de arquivos enviados (caminho original, tamanho em bytes, latitude e longitude para fotos de localização).
            </li>
            <li>
              Os membros de grupos são associados na tabela <strong className="text-wa-text-primary">ZWAGROUPMEMBER</strong> ligando sessões e membros via JID.
            </li>
            <li>
              O relacionamento com a agenda de contatos (<strong className="text-wa-text-primary">Contacts_anon.sqlite</strong>) é feito associando <code className="text-xs text-wa-text-primary">ZWHATSAPPID</code> da tabela <code className="text-xs text-wa-text-primary">ZWAPHONE</code> com o JID da conversa.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

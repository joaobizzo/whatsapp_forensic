import React, { useState, useEffect } from 'react';
import type { StatsData, InvestigatorNote } from '../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { Download, FileText, BarChart3, HelpCircle } from 'lucide-react';

interface StatsViewProps {
  stats: StatsData;
  theme?: 'dark' | 'light';
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#64748b', '#06b6d4'];

export const StatsView: React.FC<StatsViewProps> = ({ stats, theme = 'dark' }) => {
  const [savedNotes, setSavedNotes] = useState<InvestigatorNote[]>([]);
  const isLight = theme === 'light';

  useEffect(() => {
    const notes = JSON.parse(localStorage.getItem('whatsapp_forensic_notes') || '[]') as InvestigatorNote[];
    setSavedNotes(notes);
  }, []);

  const handleExportReport = () => {
    if (savedNotes.length === 0) {
      alert("Nenhuma anotação de perícia salva. Selecione mensagens no chat e crie laudos no painel lateral primeiro!");
      return;
    }

    let report = `# RELATÓRIO DE PERÍCIA COMPUTACIONAL FORENSE\n`;
    report += `**Gerado em:** ${new Date().toLocaleString()}\n`;
    report += `**Dispositivo Examinado:** WhatsApp Database ChatStorage_anon.sqlite\n`;
    report += `**Total de Mensagens Analisadas no BD:** ${stats.summary.totalMessages}\n`;
    report += `**Total de Contatos Catalogados:** ${stats.summary.totalContacts}\n`;
    report += `**Mídias Recuperadas no Disco:** ${stats.summary.mediaPresentCount} de ${stats.summary.totalMediaRecords} (${stats.summary.mediaPresencePercentage}%)\n`;
    report += `\n---\n\n`;
    report += `## EVIDÊNCIAS E ANOTAÇÕES SELECIONADAS (${savedNotes.length})\n\n`;

    savedNotes.forEach((note, index) => {
      report += `### Evidência #${index + 1}\n`;
      report += `- **ID da Mensagem (Z_PK):** ${note.messagePk}\n`;
      report += `- **Classificação:** ${note.category.toUpperCase()}\n`;
      report += `- **Data de Identificação:** ${new Date(note.createdAt).toLocaleString()}\n`;
      report += `- **Perito Responsável:** ${note.investigatorName}\n`;
      report += `- **Observação Técnica:** ${note.noteText}\n`;
      report += `\n`;
    });

    report += `\n---\n*Fim do Relatório Oficial de Perícia. Documento gerado automaticamente para fins acadêmicos e periciais.*`;

    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Relatorio_Forense_WhatsApp_${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteNote = (pk: number) => {
    if (confirm("Deseja realmente remover esta evidência do relatório?")) {
      const notes = savedNotes.filter(n => n.messagePk !== pk);
      localStorage.setItem('whatsapp_forensic_notes', JSON.stringify(notes));
      setSavedNotes(notes);
    }
  };

  // Recharts styling helpers
  const textStroke = isLight ? '#64748b' : '#94a3b8';
  const tooltipBg = isLight ? '#ffffff' : '#0f172a';
  const tooltipBorder = isLight ? '#cbd5e1' : '#334155';
  const tooltipColor = isLight ? '#1e293b' : '#e9edef';

  return (
    <div className="flex-1 bg-wa-bg text-wa-text-primary overflow-y-auto p-6 space-y-8 transition-colors duration-200">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-wa-border pb-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-8 h-8 text-emerald-500" />
          <div>
            <h1 className="text-2xl font-bold text-wa-text-primary">Painel Estatístico e Analítico Forense</h1>
            <p className="text-sm text-wa-text-secondary">Análise de padrões de vida, volumetria de mensagens e exportação de relatórios.</p>
          </div>
        </div>
        
        <button
          onClick={handleExportReport}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-4.5 py-2.5 rounded flex items-center gap-1.5 transition shadow cursor-pointer"
        >
          <Download className="w-4.5 h-4.5" />
          Exportar Relatório (.md)
        </button>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-sm transition-colors">
          <p className="text-sm text-wa-text-secondary font-semibold uppercase">Total de Conversas</p>
          <p className="text-3xl font-black text-emerald-500 dark:text-emerald-400 mt-1">{stats.summary.totalChats}</p>
          <span className="text-xs text-wa-text-secondary opacity-75">Sessões registradas no BD</span>
        </div>
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-sm transition-colors">
          <p className="text-sm text-wa-text-secondary font-semibold uppercase">Mensagens Extraídas</p>
          <p className="text-3xl font-black text-sky-500 dark:text-sky-400 mt-1">{stats.summary.totalMessages}</p>
          <span className="text-xs text-wa-text-secondary opacity-75">Registros em ZWAMESSAGE</span>
        </div>
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-sm transition-colors">
          <p className="text-sm text-wa-text-secondary font-semibold uppercase">Contatos na Agenda</p>
          <p className="text-3xl font-black text-amber-500 dark:text-amber-400 mt-1">{stats.summary.totalContacts}</p>
          <span className="text-xs text-wa-text-secondary opacity-75">Contatos salvos em Contacts</span>
        </div>
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-sm transition-colors">
          <p className="text-sm text-wa-text-secondary font-semibold uppercase">Integridade das Mídias</p>
          <p className="text-3xl font-black text-rose-500 dark:text-rose-400 mt-1">{stats.summary.mediaPresencePercentage}%</p>
          <span className="text-xs text-wa-text-secondary opacity-75" title={`Recuperadas: ${stats.summary.mediaPresentCount} | Ausentes: ${stats.summary.mediaMissingCount}`}>
            {stats.summary.mediaPresentCount} de {stats.summary.totalMediaRecords} mídias
          </span>
        </div>
      </div>

      {/* Graphs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Hourly distribution */}
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border space-y-4 transition-colors">
          <div>
            <h3 className="text-base font-semibold text-wa-text-primary">Padrão de Vida: Mensagens por Hora do Dia</h3>
            <p className="text-xs text-wa-text-secondary">Ajuda a identificar picos de comunicação e rotina diária (fuso horário UTC).</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.hourlyActivity} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="hour" stroke={textStroke} fontSize={12} tickLine={false} />
                <YAxis stroke={textStroke} fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, color: tooltipColor }} labelStyle={{ color: textStroke }} />
                <Line type="monotone" dataKey="count" stroke="#10b981" strokeWidth={3} dot={false} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Message Types Ratio */}
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border space-y-4 flex flex-col justify-between transition-colors">
          <div>
            <h3 className="text-base font-semibold text-wa-text-primary">Distribuição por Tipos de Dados</h3>
            <p className="text-xs text-wa-text-secondary">Proporção de textos, mídias e registros do sistema no banco de dados.</p>
          </div>
          <div className="flex flex-col md:flex-row items-center justify-around gap-4 h-64">
            <div className="w-1/2 h-full min-h-[180px] max-h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.messageTypes}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={2}
                    dataKey="count"
                    nameKey="type"
                  >
                    {stats.messageTypes.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, color: tooltipColor }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            <div className="text-sm space-y-1.5 w-full md:w-1/2 overflow-y-auto max-h-56 pr-2">
              {stats.messageTypes.map((item, idx) => (
                <div key={item.type} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                    <span className="text-wa-text-primary font-medium truncate max-w-[160px]">{item.type}</span>
                  </div>
                  <span className="font-semibold text-wa-text-primary font-mono">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Day of Week */}
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border space-y-4 transition-colors">
          <div>
            <h3 className="text-base font-semibold text-wa-text-primary">Frequência por Dia da Semana</h3>
            <p className="text-xs text-wa-text-secondary">Padrão de uso semanal (dias úteis vs finais de semana).</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.weekdayActivity} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="day" stroke={textStroke} fontSize={12} tickLine={false} />
                <YAxis stroke={textStroke} fontSize={12} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: tooltipBg, border: `1px solid ${tooltipBorder}`, color: tooltipColor }} />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Active Chats Leaderboard */}
        <div className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border space-y-4 flex flex-col justify-between transition-colors">
          <div>
            <h3 className="text-base font-semibold text-wa-text-primary">Interlocutores Mais Ativos</h3>
            <p className="text-xs text-wa-text-secondary">Contatos/Grupos com o maior volume acumulado de mensagens.</p>
          </div>
          <div className="h-64 overflow-y-auto pr-2 space-y-2">
            {stats.activeChats.map((c, index) => (
              <div key={c.chatId} className="flex items-center justify-between p-2 rounded-lg bg-wa-bg/40 border border-wa-border text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-wa-text-secondary w-5 text-center">#{index + 1}</span>
                  <span className="font-semibold text-wa-text-primary truncate max-w-[240px]" title={c.displayName}>{c.displayName}</span>
                </div>
                <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/20 font-mono text-xs">
                  {c.messageCount} msgs
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Forensic Notes & Report Section */}
      <div className="bg-wa-card-bg p-6 rounded-xl border border-wa-card-border space-y-4 transition-colors">
        <div className="flex items-center justify-between border-b border-wa-border pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5.5 h-5.5 text-emerald-500" />
            <h2 className="text-lg font-bold text-wa-text-primary">Anotações do Perito (Corpo de Evidências)</h2>
          </div>
          <span className="text-sm font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
            {savedNotes.length} Cadastrada(s)
          </span>
        </div>

        {savedNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-wa-text-secondary space-y-2">
            <HelpCircle className="w-12 h-12 text-wa-text-secondary opacity-40" />
            <p className="text-sm">Nenhuma constatação técnica anotada até o momento.</p>
            <p className="text-xs text-wa-text-secondary opacity-75 max-w-sm">
              Explore as conversas de chat, clique em uma mensagem suspeita e use o painel lateral <strong>Inspeção Forense</strong> para classificar e justificar evidências. Elas aparecerão aqui para gerar o relatório final.
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
            {savedNotes.map((note) => (
              <div key={note.messagePk} className="p-4 rounded-lg bg-wa-bg/40 border border-wa-border text-sm space-y-2.5 relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-wa-text-secondary text-xs">Msg Z_PK: {note.messagePk}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      note.category === 'evidencia' ? 'bg-red-500/10 text-red-655 border border-red-500/20' :
                      note.category === 'suspeito' ? 'bg-amber-500/10 text-amber-655 border border-amber-500/20' :
                      note.category === 'importante' ? 'bg-sky-500/10 text-sky-655 border border-sky-500/20' :
                      'bg-wa-panel border border-wa-border text-wa-text-primary'
                    }`}>
                      {note.category.toUpperCase()}
                    </span>
                  </div>
                  <span className="text-xs text-wa-text-secondary opacity-80">{new Date(note.createdAt).toLocaleString()}</span>
                </div>
                
                <p className="text-wa-text-primary font-medium text-sm">{note.noteText}</p>
                
                <div className="flex items-center justify-between text-xs text-wa-text-secondary pt-1 border-t border-wa-border">
                  <span>Perito: <strong className="text-wa-text-primary">{note.investigatorName}</strong></span>
                  <button 
                    onClick={() => handleDeleteNote(note.messagePk)}
                    className="text-rose-600 dark:text-rose-400 hover:opacity-85 font-bold transition cursor-pointer"
                  >
                    Excluir Evidência
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

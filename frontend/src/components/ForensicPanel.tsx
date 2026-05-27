import React, { useState, useEffect } from 'react';
import type { Message, InvestigatorNote } from '../types';
import { Shield, Database, CheckSquare, Edit, Trash2 } from 'lucide-react';

interface ForensicPanelProps {
  message: Message;
  chatId: number;
  onClose: () => void;
}

export const ForensicPanel: React.FC<ForensicPanelProps> = ({ message, chatId, onClose }) => {
  const [noteText, setNoteText] = useState('');
  const [category, setCategory] = useState<'evidencia' | 'suspeito' | 'importante' | 'outros'>('evidencia');
  const [investigatorName, setInvestigatorName] = useState(() => {
    return localStorage.getItem('forensic_investigator_name') || 'Perito Federal';
  });
  const [savedNotes, setSavedNotes] = useState<InvestigatorNote[]>([]);

  useEffect(() => {
    const notes = JSON.parse(localStorage.getItem('whatsapp_forensic_notes') || '[]') as InvestigatorNote[];
    setSavedNotes(notes);
    
    const existingNote = notes.find(n => n.messagePk === message.pk);
    if (existingNote) {
      setNoteText(existingNote.noteText);
      setCategory(existingNote.category);
    } else {
      setNoteText('');
      setCategory('evidencia');
    }
  }, [message.pk]);

  const handleSaveNote = () => {
    const notes = JSON.parse(localStorage.getItem('whatsapp_forensic_notes') || '[]') as InvestigatorNote[];
    const cleanNotes = notes.filter(n => n.messagePk !== message.pk);
    
    if (noteText.trim()) {
      const newNote: InvestigatorNote = {
        messagePk: message.pk,
        chatId: chatId,
        noteText: noteText,
        category: category,
        createdAt: new Date().toISOString(),
        investigatorName: investigatorName
      };
      cleanNotes.push(newNote);
    }
    
    localStorage.setItem('whatsapp_forensic_notes', JSON.stringify(cleanNotes));
    localStorage.setItem('forensic_investigator_name', investigatorName);
    setSavedNotes(cleanNotes);
    alert('Anotação de perícia salva!');
  };

  const handleDeleteNote = () => {
    const notes = JSON.parse(localStorage.getItem('whatsapp_forensic_notes') || '[]') as InvestigatorNote[];
    const cleanNotes = notes.filter(n => n.messagePk !== message.pk);
    localStorage.setItem('whatsapp_forensic_notes', JSON.stringify(cleanNotes));
    setSavedNotes(cleanNotes);
    setNoteText('');
    alert('Anotação removida.');
  };

  const hasSavedNote = savedNotes.some(n => n.messagePk === message.pk);

  return (
    <div className="flex flex-col h-full bg-wa-panel text-wa-text-primary border-l border-wa-border w-[400px] shrink-0 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-wa-border bg-wa-header">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-500" />
          <h2 className="font-bold text-lg text-emerald-500">Inspeção Forense</h2>
        </div>
        <button 
          onClick={onClose}
          className="text-wa-text-secondary hover:text-wa-text-primary text-sm font-semibold px-3 py-1.5 rounded bg-wa-input-bg border border-wa-border hover:bg-wa-hover-tile transition cursor-pointer"
        >
          Fechar
        </button>
      </div>

      <div className="p-4 space-y-6">
        {/* Basic Meta */}
        <div className="p-3 bg-wa-bg rounded-lg border border-wa-border text-sm space-y-2.5">
          <div className="flex justify-between">
            <span className="text-wa-text-secondary font-medium">Registro (Z_PK):</span>
            <span className="font-bold text-wa-text-primary">{message.pk}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-wa-text-secondary font-medium">Tipo de Mensagem:</span>
            <span className="font-bold text-sky-600 dark:text-sky-400">
              {message.messageType === 0 ? 'Texto (Type 0)' :
               message.messageType === 1 ? 'Imagem (Type 1)' :
               message.messageType === 2 ? 'Vídeo (Type 2)' :
               message.messageType === 3 ? 'Áudio/Voz (Type 3)' :
               message.messageType === 4 ? 'Contato (Type 4)' :
               message.messageType === 5 ? 'Localização (Type 5)' :
               message.messageType === 6 ? 'Evento de Grupo (Type 6)' :
               message.messageType === 7 ? 'Link/URL (Type 7)' :
               message.messageType === 10 ? 'Chamada (Type 10)' : `Outro (${message.messageType})`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-wa-text-secondary font-medium">Remetente:</span>
            <span className="font-bold text-amber-600 dark:text-amber-400 truncate max-w-[200px]" title={message.fromJid || ''}>
              {message.isFromMe ? 'Você (Dispositivo)' : message.senderName}
            </span>
          </div>
        </div>

        {/* Investigator Note */}
        <div className="space-y-2">
          <h3 className="text-base font-semibold flex items-center gap-1.5 text-wa-text-primary">
            <CheckSquare className="w-4.5 h-4.5 text-emerald-500" />
            Laudo / Anotação da Perícia
          </h3>
          <div className="p-3 bg-wa-bg/30 border border-wa-border rounded-lg space-y-3">
            <div className="space-y-1">
              <label className="text-xs text-wa-text-secondary font-medium block">Nome do Perito:</label>
              <input 
                type="text" 
                value={investigatorName} 
                onChange={(e) => setInvestigatorName(e.target.value)} 
                className="w-full bg-wa-input-bg border border-wa-border rounded px-2.5 py-1.5 text-sm text-wa-text-primary focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-wa-text-secondary font-medium block">Classificação Forense:</label>
              <select 
                value={category} 
                onChange={(e) => setCategory(e.target.value as any)} 
                className="w-full bg-wa-input-bg border border-wa-border rounded px-2.5 py-1.5 text-sm text-wa-text-primary focus:outline-none focus:border-emerald-500"
              >
                <option value="evidencia">Evidência Material (Corpo do Delito)</option>
                <option value="suspeito">Conversa Suspeita</option>
                <option value="importante">Fato Relevante</option>
                <option value="outros">Observações Gerais</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-wa-text-secondary font-medium block">Descrição da Constatação:</label>
              <textarea 
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Insira as observações periciais sobre esta mensagem..."
                className="w-full h-24 bg-wa-input-bg border border-wa-border rounded px-2.5 py-1.5 text-sm text-wa-text-primary focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={handleSaveNote}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-sm py-2 font-bold transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <Edit className="w-4 h-4" />
                Salvar Laudo
              </button>
              {hasSavedNote && (
                <button 
                  onClick={handleDeleteNote}
                  className="bg-rose-650 hover:bg-rose-600 text-white rounded text-sm px-3 py-2 transition flex items-center justify-center cursor-pointer"
                  title="Remover anotação"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Raw Database Row */}
        <div className="space-y-2">
          <h3 className="text-base font-semibold flex items-center gap-1.5 text-wa-text-primary">
            <Database className="w-4.5 h-4.5 text-amber-500" />
            Estrutura SQLite Raw (Colunas)
          </h3>
          <div className="bg-wa-json-bg p-2.5 rounded-lg border border-wa-border text-xs font-mono text-wa-json-text overflow-x-auto max-h-56 shadow-inner">
            <pre>{JSON.stringify(message.rawMetadata, null, 2)}</pre>
          </div>
        </div>

      </div>
    </div>
  );
};

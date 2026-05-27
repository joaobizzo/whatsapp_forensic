import React, { useEffect, useRef } from 'react';
import type { Message, Chat } from '../types';
import { MapPin, Phone, Video, User, FileAudio, AlertCircle, Calendar, Shield, Search } from 'lucide-react';

interface ChatWindowProps {
  chat: Chat;
  messages: Message[];
  activeMessagePk: number | null;
  onSelectMessage: (msg: Message) => void;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ 
  chat, 
  messages, 
  activeMessagePk, 
  onSelectMessage 
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  const [savedNotes, setSavedNotes] = React.useState<{ messagePk: number; category: string; noteText: string }[]>([]);

  React.useEffect(() => {
    const loadNotes = () => {
      const notes = JSON.parse(localStorage.getItem('whatsapp_forensic_notes') || '[]') as any[];
      setSavedNotes(notes.map(n => ({
        messagePk: n.messagePk,
        category: n.category,
        noteText: n.noteText
      })));
    };
    loadNotes();
    const interval = setInterval(loadNotes, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (activeMessagePk && messageRefs.current[activeMessagePk]) {
      // Scroll to searched message
      messageRefs.current[activeMessagePk]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      // Scroll to bottom by default
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }
  }, [messages, activeMessagePk]);

  // Formats bytes to readable size
  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Convert seconds to mm:ss
  const formatDuration = (sec: number) => {
    if (!sec) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const renderMessageContent = (msg: Message) => {
    // Message Type 0: Text, 7: URL
    if (msg.messageType === 0 || msg.messageType === 7) {
      return (
        <p className="text-wa-text-primary text-base whitespace-pre-wrap break-words leading-relaxed select-text">
          {msg.text}
        </p>
      );
    }

    // Message Type 1: Image
    if (msg.messageType === 1) {
      if (msg.media && msg.media.status === 'present') {
        return (
          <div className="space-y-1">
            <img 
              src={`http://127.0.0.1:8000${msg.media.url}`} 
              alt="Mídia de chat" 
              className="rounded-lg max-w-full max-h-80 object-cover cursor-pointer hover:opacity-95 transition"
            />
            {msg.text && <p className="text-wa-text-primary text-base mt-1.5">{msg.text}</p>}
            <p className="text-xs text-wa-text-secondary font-semibold uppercase">{msg.media.filename} ({formatBytes(msg.media.fileSize)})</p>
          </div>
        );
      } else {
        return (
          <div className="bg-wa-error-bg border border-wa-error-border p-3 rounded-lg flex items-start gap-2.5 max-w-[280px]">
            <AlertCircle className="w-5 h-5 text-wa-error-text shrink-0 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="text-wa-error-text font-bold">Mídia Ausente no Disco</p>
              <p className="text-xs text-wa-text-secondary break-all leading-tight">
                Arquivo: {msg.media ? msg.media.filename : 'Sem nome'}
              </p>
              {msg.media && <p className="text-xs text-wa-text-secondary opacity-75 font-semibold">Tamanho: {formatBytes(msg.media.fileSize)}</p>}
            </div>
          </div>
        );
      }
    }

    // Message Type 2: Video
    if (msg.messageType === 2) {
      return (
        <div className="bg-wa-warn-bg border border-wa-warn-border p-3 rounded-lg flex items-start gap-2.5 max-w-[280px]">
          <Video className="w-5 h-5 text-wa-warn-text shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="text-wa-warn-text font-bold">Vídeo Registrado (ZMediaItem)</p>
            <p className="text-xs text-wa-text-secondary break-all leading-tight">
              Arquivo: {msg.media ? msg.media.filename : 'Sem nome'}
            </p>
            <div className="flex gap-2 text-xs text-wa-text-secondary opacity-75">
              {msg.media && <span>Tam: {formatBytes(msg.media.fileSize)}</span>}
              {msg.media && msg.media.duration > 0 && <span>Duração: {formatDuration(msg.media.duration)}</span>}
            </div>
            <div className="text-xs bg-wa-bg border border-wa-border p-1.5 rounded mt-1 text-wa-text-primary font-semibold">
              ⚠️ Não presente ou no formato MOV não suportado localmente.
            </div>
          </div>
        </div>
      );
    }

    // Message Type 3: Audio / Voice Note
    if (msg.messageType === 3) {
      if (msg.media && msg.media.status === 'present') {
        return (
          <div className="space-y-1.5 w-72">
            <div className="flex items-center gap-2 bg-wa-panel border border-wa-border dark:bg-[#182232] dark:border-none p-2 rounded-lg">
              <FileAudio className="w-8 h-8 text-emerald-500 shrink-0" />
              <audio 
                controls 
                src={`http://127.0.0.1:8000${msg.media.url}`} 
                className="w-full h-8 text-wa-text-primary accent-emerald-500"
              />
            </div>
            <p className="text-xs text-wa-text-secondary font-semibold font-mono">{msg.media.filename} ({formatBytes(msg.media.fileSize)})</p>
          </div>
        );
      } else {
        return (
          <div className="bg-wa-error-bg border border-wa-error-border p-3 rounded-lg flex items-start gap-2.5 max-w-[280px]">
            <FileAudio className="w-5 h-5 text-wa-error-text shrink-0 mt-0.5 animate-pulse" />
            <div className="space-y-1 text-sm">
              <p className="text-wa-error-text font-bold">Áudio/Voz Ausente</p>
              <p className="text-xs text-wa-text-secondary break-all leading-tight">
                Arquivo: {msg.media ? msg.media.filename : 'Sem nome'}
              </p>
              {msg.media && <p className="text-xs text-wa-text-secondary opacity-75">Tamanho: {formatBytes(msg.media.fileSize)}</p>}
            </div>
          </div>
        );
      }
    }

    // Message Type 4: Contact card / vCard
    if (msg.messageType === 4) {
      return (
        <div className="bg-wa-input-bg p-3.5 rounded-xl border border-wa-border w-72 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-wa-header flex items-center justify-center border border-wa-border">
              <User className="w-6 h-6 text-wa-text-primary" />
            </div>
            <div className="overflow-hidden">
              <h4 className="font-bold text-wa-text-primary text-sm truncate">{msg.vcardName || 'Contato Compartilhado'}</h4>
              <p className="text-xs text-wa-text-secondary">Cartão de Contato vCard</p>
            </div>
          </div>
          {msg.vcardString && (
            <details className="text-xs text-wa-text-secondary bg-wa-bg p-2 rounded max-h-28 overflow-y-auto font-mono cursor-pointer border border-wa-border">
              <summary className="font-bold mb-1 focus:outline-none">Ver código vCard raw</summary>
              <pre className="whitespace-pre-wrap">{msg.vcardString}</pre>
            </details>
          )}
        </div>
      );
    }

    // Message Type 5: Location
    if (msg.messageType === 5) {
      const lat = msg.latitude;
      const lng = msg.longitude;
      const mapUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
      return (
        <div className="bg-wa-input-bg p-3.5 rounded-xl border border-wa-border w-72 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div className="text-sm">
              <h4 className="font-bold text-wa-text-primary text-sm">Localização Recebida</h4>
              <p className="text-xs text-wa-text-secondary mt-0.5">Coordenadas de GPS obtidas:</p>
              <p className="font-mono text-xs text-wa-text-primary mt-1">Lat: {lat?.toFixed(6)}</p>
              <p className="font-mono text-xs text-wa-text-primary">Lng: {lng?.toFixed(6)}</p>
            </div>
          </div>
          
          <a 
            href={mapUrl} 
            target="_blank" 
            rel="noopener noreferrer"
            className="w-full bg-wa-bg hover:bg-wa-hover-tile border border-wa-border text-emerald-600 dark:text-emerald-400 rounded font-bold text-xs py-2 text-center block transition"
          >
            Abrir no Google Maps
          </a>
        </div>
      );
    }

    // Message Type 10: Call history
    if (msg.messageType === 10) {
      const isVideo = msg.groupEventType === 2;
      return (
        <div className="flex items-center gap-2 bg-wa-panel border border-wa-border dark:bg-[#182232]/80 dark:border-slate-800 px-3 py-2.5 rounded-lg text-sm w-64">
          {isVideo ? (
            <Video className="w-5 h-5 text-sky-500" />
          ) : (
            <Phone className="w-5 h-5 text-emerald-500" />
          )}
          <div className="flex-1">
            <p className="font-bold text-wa-text-primary text-sm">
              {isVideo ? 'Chamada de Vídeo' : 'Chamada de Voz'}
            </p>
            <p className="text-xs text-red-500 dark:text-rose-400 font-bold">Perdida / Sem Resposta</p>
          </div>
        </div>
      );
    }

    return (
      <div className="text-wa-text-secondary italic text-sm">
        [Mensagem de Tipo {msg.messageType} não renderizada diretamente]
      </div>
    );
  };

  const [localSearch, setLocalSearch] = React.useState('');

  const filteredMessages = messages.filter(msg => {
    if (!localSearch.trim()) return true;
    return msg.text && msg.text.toLowerCase().includes(localSearch.toLowerCase());
  });

  const handleBubbleClick = (msg: Message) => {
    if (localSearch) {
      setLocalSearch('');
      // Wait for list to restore before scrolling
      setTimeout(() => {
        messageRefs.current[msg.pk]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        onSelectMessage(msg);
      }, 50);
    } else {
      onSelectMessage(msg);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 h-full overflow-hidden bg-wa-chat-bg">
      {/* Internal Chat Search Bar */}
      <div className="bg-wa-panel p-2 border-b border-wa-border flex items-center justify-between shrink-0 px-4">
        <div className="relative flex-1 max-w-xs">
          <input 
            type="text" 
            placeholder="Buscar nesta conversa..." 
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full bg-wa-input-bg border-none rounded-lg pl-9 pr-8 py-1.5 text-xs text-wa-text-primary focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-wa-text-secondary"
          />
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-wa-text-secondary" />
          {localSearch && (
            <button 
              onClick={() => setLocalSearch('')}
              className="absolute right-3 top-2.5 text-wa-text-secondary hover:text-wa-text-primary text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
        {localSearch && (
          <span className="text-[10px] text-wa-text-secondary font-semibold bg-wa-bg px-2 py-1 rounded border border-wa-border">
            {filteredMessages.length} resultado(s)
          </span>
        )}
      </div>

      <div 
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-wa-chat-bg relative"
        ref={scrollRef}
        style={{
          backgroundImage: `radial-gradient(circle, rgba(16, 185, 129, 0.06) 1.2px, transparent 1.2px)`,
          backgroundSize: '16px 16px'
        }}
      >
        {filteredMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-wa-text-secondary text-sm">
            {localSearch ? 'Nenhum resultado nesta busca.' : 'Sem mensagens nesta conversa.'}
          </div>
        ) : (
          filteredMessages.map((msg) => {
            // Check if message is a system message (Type 6 or Group System)
            if (msg.messageType === 6) {
              let sysText = msg.text;
              if (!sysText) {
                if (msg.groupEventType === 1) sysText = `Criou o grupo`;
                else if (msg.groupEventType === 2) sysText = `${msg.senderName} entrou ou foi adicionado`;
                else if (msg.groupEventType === 3) sysText = `${msg.senderName} saiu ou foi removido`;
                else sysText = `Mensagem do sistema`;
              } else if (msg.groupEventType === 1) {
                sysText = `${msg.senderName} alterou o assunto do grupo para "${sysText}"`;
              }
              
              return (
                <div key={msg.pk} className="flex justify-center my-2" ref={(el) => { messageRefs.current[msg.pk] = el; }}>
                  <span className="bg-wa-system-bg text-wa-system-text text-[10px] font-bold px-3 py-1 rounded-md border border-wa-border/30 shadow-sm max-w-sm text-center">
                    🛠️ {sysText}
                  </span>
                </div>
              );
            }

            const isHighlight = msg.pk === activeMessagePk;
            const noteObj = savedNotes.find(n => n.messagePk === msg.pk);
            const hasNote = !!noteObj;

            return (
              <div 
                key={msg.pk} 
                ref={(el) => { messageRefs.current[msg.pk] = el; }}
                className={`flex w-full ${msg.isFromMe ? 'justify-end' : 'justify-start'}`}
              >
                {/* Message Bubble Container */}
                <div 
                  onClick={() => handleBubbleClick(msg)}
                  className={`max-w-[80%] md:max-w-[70%] p-2 rounded-xl shadow-md border cursor-pointer hover:shadow-lg transition-all duration-300 relative group ${
                    msg.isFromMe 
                      ? (hasNote ? 'bg-wa-bubble-sent-laudo border-amber-500 ring-1 ring-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.2)] text-wa-bubble-sent-text rounded-tr-none' : 'bg-wa-bubble-sent border-wa-border text-wa-bubble-sent-text rounded-tr-none')
                      : (hasNote ? 'bg-wa-bubble-recv-laudo border-amber-500 ring-1 ring-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.2)] text-wa-bubble-recv-text rounded-tl-none' : 'bg-wa-bubble-recv border-wa-border text-wa-bubble-recv-text rounded-tl-none')
                  } ${
                    isHighlight 
                      ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-wa-bg animate-pulse scale-[1.02]' 
                      : ''
                  }`}
                >
                  {/* Forensic Highlight tag */}
                  {isHighlight && (
                    <span className="absolute -top-3 left-2 bg-emerald-500 text-slate-950 text-[8px] font-black px-1.5 py-0.5 rounded shadow flex items-center gap-0.5 z-10">
                      <Calendar className="w-2.5 h-2.5" /> ALVO PESQUISADO
                    </span>
                  )}

                  {/* Forensic Note Category Badge at top inside bubble */}
                  {hasNote && (
                    <div className="text-[8px] text-amber-500 font-extrabold flex items-center gap-1 mb-1.5 bg-wa-bg px-2 py-0.5 rounded border border-amber-500/30 shadow-inner select-none w-fit">
                      <Shield className="w-2.5 h-2.5 text-amber-500" />
                      <span>LAUDO: {noteObj.category.toUpperCase()}</span>
                    </div>
                  )}

                  {/* Sender name for group chats received */}
                  {!msg.isFromMe && chat.isGroup && (
                    <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 mb-1 select-none">
                      {msg.senderName}
                    </p>
                  )}

                  {/* Main bubble content */}
                  <div className="pr-10 pb-2">
                    {renderMessageContent(msg)}
                  </div>

                  {/* Forensic Note text snippet inside bubble */}
                  {hasNote && (
                    <div className="mt-2 p-1.5 bg-wa-bg rounded border border-amber-500/20 text-[9px] text-amber-700 dark:text-amber-300 italic font-medium leading-relaxed select-text">
                      📝 Perícia: "{noteObj.noteText}"
                    </div>
                  )}

                  {/* Date & Metadata label bottom right */}
                  <div className="absolute bottom-1 right-2 flex items-center gap-1.5 select-none opacity-80">
                    {/* Forensic Badge marker inside bubble */}
                    {msg.rawMetadata.ZMEDIAITEM && (
                      <span className="text-[8px] bg-wa-bg/60 text-sky-500 dark:text-sky-400 font-bold px-1 rounded-sm border border-wa-border/30">
                        MÍDIA
                      </span>
                    )}
                    <span className="text-[9px] text-wa-text-secondary font-mono">
                      {msg.dateStr.split(' ')[1]?.slice(0, 5) || ''}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

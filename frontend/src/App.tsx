import { useState, useEffect } from 'react';
import type { Chat, Message, Contact, StatsData, DbInfo } from './types';
import { ChatWindow } from './components/ChatWindow';
import { ForensicPanel } from './components/ForensicPanel';
import { StatsView } from './components/StatsView';
import { ContactsView } from './components/ContactsView';
import { GlobalSearch } from './components/GlobalSearch';
import { GroupMembersPanel } from './components/GroupMembersPanel';
import { DbInfoView } from './components/DbInfoView';
import { 
  Shield, 
  MessageSquare, 
  Users, 
  BarChart3, 
  Search, 
  Database,
  UserCheck,
  Sun,
  Moon
} from 'lucide-react';

function App() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [groupMembers, setGroupMembers] = useState<any[]>([]);
  const [dbInfo, setDbInfo] = useState<DbInfo | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('wa-forensics-theme') as 'light' | 'dark') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('wa-forensics-theme', theme);
    const root = window.document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
    }
  }, [theme]);
  
  // Navigation & panels
  const [view, setView] = useState<'intro' | 'chat' | 'contacts' | 'stats' | 'search'>('intro');
  const [activeMessage, setActiveMessage] = useState<Message | null>(null);
  const [searchedMessagePk, setSearchedMessagePk] = useState<number | null>(null);
  
  // Search filter for the chats sidebar
  const [chatSearch, setChatSearch] = useState('');
  
  // Loading states
  const [loadingChats, setLoadingChats] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Initial Fetches
  useEffect(() => {
    fetchChats();
    fetchContacts();
    fetchStats();
    fetchDbInfo();
  }, []);

  // Fetch Messages and Group Members when Active Chat changes
  useEffect(() => {
    if (activeChatId !== null) {
      fetchMessages(activeChatId);
      const activeChatObj = chats.find(c => c.id === activeChatId);
      if (activeChatObj && activeChatObj.isGroup) {
        fetchGroupMembers(activeChatId);
      } else {
        setGroupMembers([]);
      }
    } else {
      setMessages([]);
      setActiveMessage(null);
      setGroupMembers([]);
    }
  }, [activeChatId, chats]);

  const fetchChats = async () => {
    setLoadingChats(true);
    try {
      const res = await fetch('http://127.0.0.1:8000/api/chats');
      if (res.ok) {
        const data = await res.json();
        setChats(data);
      }
    } catch (err) {
      console.error("Error fetching chats:", err);
    } finally {
      setLoadingChats(false);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/contacts');
      if (res.ok) {
        const data = await res.json();
        setContacts(data);
      }
    } catch (err) {
      console.error("Error fetching contacts:", err);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error("Error fetching stats:", err);
    }
  };

  const fetchDbInfo = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/db-info');
      if (res.ok) {
        const data = await res.json();
        setDbInfo(data);
      }
    } catch (err) {
      console.error("Error fetching db info:", err);
    }
  };

  const fetchMessages = async (chatId: number) => {
    setLoadingMessages(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/chats/${chatId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
    } finally {
      setLoadingMessages(false);
    }
  };

  const fetchGroupMembers = async (chatId: number) => {
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/chats/${chatId}/members`);
      if (res.ok) {
        const data = await res.json();
        setGroupMembers(data);
      }
    } catch (err) {
      console.error("Error fetching group members:", err);
    }
  };

  const handleSelectChat = (chatId: number) => {
    setActiveChatId(chatId);
    setSearchedMessagePk(null);
    setView('chat');
  };

  const handleSelectMessageFromSearch = (chatSessionId: number, messagePk: number) => {
    setActiveChatId(chatSessionId);
    setSearchedMessagePk(messagePk);
    setView('chat');
    
    // Auto open inspector panel for this searched message
    const msgObj = messages.find(m => m.pk === messagePk);
    if (msgObj) {
      setActiveMessage(msgObj);
    } else {
      // If messages not loaded yet, we fetch them and select it in the window scroll effect
      fetchMessages(chatSessionId).then((data: any) => {
        const loadedMessages = data || [];
        const found = loadedMessages.find((m: any) => m.pk === messagePk);
        if (found) setActiveMessage(found);
      });
    }
  };

  const handleSelectMessageForInspector = (msg: Message) => {
    setActiveMessage(msg);
  };

  // Filter chats list
  const filteredChats = chats.filter(c => 
    c.displayName.toLowerCase().includes(chatSearch.toLowerCase()) ||
    c.lastMessageText.toLowerCase().includes(chatSearch.toLowerCase())
  );

  const activeChatObj = chats.find(c => c.id === activeChatId);

  return (
    <div className="flex flex-col h-screen w-screen bg-wa-bg text-wa-text-primary overflow-hidden font-sans select-none">
      
      {/* Top Navbar */}
      <header className="h-14 bg-wa-header border-b border-wa-border flex items-center justify-between px-4 md:px-6 shrink-0 z-10 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="bg-emerald-600 p-1.5 rounded-lg text-slate-100 shadow flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-bold tracking-wide text-wa-text-primary flex items-center gap-2">
              Visualizador de Mensagens Whatsapp <span className="text-xs bg-emerald-500/20 text-emerald-400 font-extrabold px-2 py-1 rounded border border-emerald-500/30">Forensics PRO</span>
            </h1>
            <p className="text-xs md:text-sm text-wa-text-secondary font-medium">Laboratório de Computação Forense e Perícia Digital</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div className="hidden sm:flex items-center gap-1.5 bg-wa-input-bg px-3 py-1.5 rounded-lg border border-wa-border text-xs text-wa-text-secondary">
            <Database className="w-3.5 h-3.5 text-sky-400" />
            <span>Banco: <strong className="text-wa-text-primary font-mono text-xs">ChatStorage_anon.sqlite</strong></span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md text-xs font-bold">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Perfil: Perito</span>
          </div>
          <button
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="p-2 rounded-lg text-wa-text-secondary hover:text-wa-text-primary hover:bg-wa-hover-tile transition-all duration-200 cursor-pointer shadow-sm border border-wa-border bg-wa-panel"
            title={theme === 'light' ? 'Ativar Modo Escuro' : 'Ativar Modo Claro'}
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        
        {/* Sidebar Left: Navigation & Chats */}
        <aside className="w-[320px] md:w-[360px] border-r border-wa-border bg-wa-panel flex flex-col shrink-0">
          
          {/* Quick Views Navigation */}
          <div className="grid grid-cols-4 gap-1 p-2 bg-wa-header shrink-0 border-b border-wa-border">
            <button 
              onClick={() => setView('intro')}
              className={`flex flex-col items-center justify-center p-1.5 rounded-lg transition text-xs md:text-sm font-bold cursor-pointer ${
                view === 'intro' ? 'bg-[#005c4b] text-white' : 'text-wa-text-secondary hover:bg-wa-hover-tile hover:text-wa-text-primary'
              }`}
            >
              <Database className="w-5 h-5 mb-0.5" />
              BD Info
            </button>
            <button 
              onClick={() => {
                if (chats.length > 0 && activeChatId === null) {
                  setActiveChatId(chats[0].id);
                }
                setView('chat');
              }}
              className={`flex flex-col items-center justify-center p-1.5 rounded-lg transition text-xs md:text-sm font-bold cursor-pointer ${
                view === 'chat' ? 'bg-[#005c4b] text-white' : 'text-wa-text-secondary hover:bg-wa-hover-tile hover:text-wa-text-primary'
              }`}
            >
              <MessageSquare className="w-5 h-5 mb-0.5" />
              Conversas
            </button>
            <button 
              onClick={() => setView('contacts')}
              className={`flex flex-col items-center justify-center p-1.5 rounded-lg transition text-xs md:text-sm font-bold cursor-pointer ${
                view === 'contacts' ? 'bg-[#005c4b] text-white' : 'text-wa-text-secondary hover:bg-wa-hover-tile hover:text-wa-text-primary'
              }`}
            >
              <Users className="w-5 h-5 mb-0.5" />
              Contatos
            </button>
            <button 
              onClick={() => setView('stats')}
              className={`flex flex-col items-center justify-center p-1.5 rounded-lg transition text-xs md:text-sm font-bold cursor-pointer ${
                view === 'stats' ? 'bg-[#005c4b] text-white' : 'text-wa-text-secondary hover:bg-wa-hover-tile hover:text-wa-text-primary'
              }`}
            >
              <BarChart3 className="w-5 h-5 mb-0.5" />
              Estatísticas
            </button>
          </div>

          {/* Chat Search Bar */}
          <div className="p-3 bg-wa-panel border-b border-wa-border shrink-0 flex items-center gap-2">
            <div className="relative flex-1">
              <input 
                type="text" 
                placeholder="Filtrar conversas..." 
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                className="w-full bg-wa-input-bg text-wa-text-primary border-none rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500 placeholder-wa-text-secondary"
              />
              <Search className="absolute left-3 top-3 w-4 h-4 text-wa-text-secondary" />
            </div>

            <button
              onClick={() => setView('search')}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                view === 'search' ? 'bg-[#005c4b] text-white' : 'bg-wa-input-bg border-wa-border text-wa-text-secondary hover:bg-wa-hover-tile'
              }`}
              title="Pesquisa Global por palavras-chave"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>

          {/* Chats scroll list */}
          <div className="flex-1 overflow-y-auto bg-wa-panel">
            {loadingChats ? (
              <div className="flex items-center justify-center py-10 text-sm text-slate-500">
                Carregando conversas do BD...
              </div>
            ) : filteredChats.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                Nenhuma conversa encontrada.
              </div>
            ) : (
              filteredChats.map((c) => {
                const isActive = activeChatId === c.id && view === 'chat';
                const initials = c.displayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
                
                return (
                  <div 
                    key={c.id}
                    onClick={() => handleSelectChat(c.id)}
                    className={`flex items-center gap-3 p-3.5 cursor-pointer border-b border-wa-border transition ${
                      isActive ? 'bg-wa-active-tile' : 'hover:bg-wa-hover-tile'
                    }`}
                  >
                    {/* Avatar with Initials */}
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm shrink-0 select-none ${
                      c.isGroup 
                        ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 font-black' 
                        : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-black'
                    }`}>
                      {initials || 'WA'}
                    </div>

                    {/* Chat details summary */}
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex justify-between items-baseline gap-1">
                        <h4 className="font-bold text-wa-text-primary text-base truncate max-w-[150px]" title={c.displayName}>
                          {c.displayName}
                        </h4>
                        <span className="text-xs text-wa-text-secondary font-mono shrink-0">
                          {c.lastMessageDateStr ? (() => {
                            const datePart = c.lastMessageDateStr.split(' ')[0];
                            const parts = datePart.split('-');
                            return parts.length === 3 ? `${parts[2]}/${parts[1]}` : datePart;
                          })() : ''}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center gap-1">
                        <p className="text-xs md:text-sm text-wa-text-secondary truncate pr-4">
                          {c.lastMessageText || <span className="italic">[Sem prévia de texto]</span>}
                        </p>
                        {c.unreadCount > 0 && (
                          <span className="bg-emerald-500 text-slate-950 font-black text-xs min-w-5 h-5 px-1.5 rounded-full flex items-center justify-center shrink-0">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Center Panel: Changes based on view state */}
        <main className="flex-1 bg-wa-bg flex flex-col min-w-0">
          {view === 'intro' && (
            <DbInfoView dbInfo={dbInfo} />
          )}

          {view === 'chat' && activeChatObj && (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Chat Header */}
              <div className="h-16 bg-wa-header px-4 flex items-center justify-between border-b border-wa-border shrink-0 py-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black text-sm shrink-0">
                    {activeChatObj.displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-wa-text-primary text-base md:text-lg truncate" title={activeChatObj.displayName}>
                      {activeChatObj.displayName}
                    </h3>
                    <p className="text-xs text-wa-text-secondary truncate font-mono font-semibold mt-0.5">
                      JID: {activeChatObj.jid}
                    </p>
                  </div>
                </div>
                
                {/* Forensic Tag count badge */}
                <div className="text-sm text-wa-text-secondary font-semibold">
                  {messages.length} mensagens extraídas
                </div>
              </div>

              {/* Scrollable messages area */}
              {loadingMessages ? (
                <div className="flex-1 flex items-center justify-center text-sm text-wa-text-secondary">
                  Carregando fluxo de mensagens...
                </div>
              ) : (
                <ChatWindow 
                  chat={activeChatObj}
                  messages={messages}
                  activeMessagePk={searchedMessagePk}
                  onSelectMessage={handleSelectMessageForInspector}
                />
              )}
            </div>
          )}

          {view === 'contacts' && (
            <ContactsView contacts={contacts} />
          )}

          {view === 'stats' && stats && (
            <StatsView stats={stats} theme={theme} />
          )}

          {view === 'search' && (
            <GlobalSearch onSelectMessage={handleSelectMessageFromSearch} />
          )}
        </main>

        {/* Sidebar Right: Forensic Inspector or Group Members Panel */}
        {view === 'chat' && (
          activeMessage ? (
            <ForensicPanel 
              message={activeMessage}
              chatId={activeChatId || 0}
              onClose={() => setActiveMessage(null)}
            />
          ) : (
            activeChatObj && activeChatObj.isGroup && (
              <GroupMembersPanel 
                members={groupMembers}
                groupName={activeChatObj.displayName}
              />
            )
          )
        )}

      </div>
    </div>
  );
}

export default App;

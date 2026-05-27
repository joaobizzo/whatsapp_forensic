import React, { useState } from 'react';
import type { SearchResult } from '../types';
import { Search, MessageSquare, ArrowRight } from 'lucide-react';

interface GlobalSearchProps {
  onSelectMessage: (chatSessionId: number, messagePk: number) => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ onSelectMessage }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(`http://127.0.0.1:8000/api/search?q=${encodeURIComponent(query)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 bg-wa-bg text-wa-text-primary flex flex-col h-full overflow-hidden transition-colors duration-200">
      {/* Header & Form */}
      <div className="p-6 border-b border-wa-border shrink-0">
        <div className="flex items-center gap-2 mb-4">
          <Search className="w-8 h-8 text-emerald-500" />
          <div>
            <h1 className="text-2xl font-bold text-wa-text-primary">Pesquisa Global de Mensagens</h1>
            <p className="text-sm text-wa-text-secondary">Busca por termos e palavras-chave em todo o banco de dados (29.2k+ mensagens).</p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 max-w-lg">
          <input 
            type="text" 
            placeholder="Digite palavras-chave, nomes, links..." 
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-wa-input-bg border border-wa-border rounded-lg px-4 py-2.5 text-sm text-wa-text-primary focus:outline-none focus:border-emerald-500 placeholder-wa-text-secondary"
          />
          <button 
            type="submit" 
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-5 py-2.5 rounded-lg transition shadow cursor-pointer"
            disabled={loading}
          >
            {loading ? 'Buscando...' : 'Pesquisar'}
          </button>
        </form>
      </div>

      {/* Results listing */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="text-center text-wa-text-secondary py-12 text-base">
            Vasculhando banco de dados...
          </div>
        ) : results.length === 0 ? (
          <div className="text-center text-wa-text-secondary py-12 text-sm">
            Nenhum resultado de busca para exibir. Digite acima para iniciar a varredura.
          </div>
        ) : (
          <div className="space-y-4 max-w-4xl">
            <p className="text-sm text-wa-text-secondary font-semibold uppercase">{results.length} correspondências encontradas no BD:</p>
            <div className="space-y-2">
              {results.map(r => (
                <div 
                  key={r.msgPk} 
                  onClick={() => onSelectMessage(r.chatSessionId, r.msgPk)}
                  className="bg-wa-card-bg p-4 rounded-xl border border-wa-card-border shadow-sm flex items-start gap-4 hover:border-wa-text-secondary/30 hover:bg-wa-hover-tile cursor-pointer transition group"
                >
                  <div className="bg-wa-bg p-2.5 rounded-lg border border-wa-border shrink-0 mt-0.5">
                    <MessageSquare className="w-5.5 h-5.5 text-emerald-500" />
                  </div>
                  
                  <div className="flex-1 space-y-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-wa-text-primary text-sm truncate max-w-[300px]">
                        {r.chatDisplayName}
                      </h4>
                      <span className="text-xs text-wa-text-secondary opacity-75 font-mono">{r.dateStr}</span>
                    </div>
                    
                    <p className="text-wa-text-primary text-sm line-clamp-2 italic bg-wa-bg/50 p-2.5 rounded border border-wa-border">
                      "{r.text}"
                    </p>
                    
                    <div className="flex items-center justify-between pt-1 text-xs text-wa-text-secondary">
                      <span>Mensagem ID: <strong className="font-mono text-wa-text-primary">{r.msgPk}</strong> | Remetente: <strong className="text-amber-600 dark:text-amber-400">{r.isFromMe ? 'Você' : 'Outro'}</strong></span>
                      <span className="text-emerald-500 flex items-center gap-1 group-hover:translate-x-1 transition-transform font-bold">
                        Ir para conversa <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

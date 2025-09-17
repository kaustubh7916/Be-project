import React, { useState } from 'react';
import PromptCard from './components/PromptCard';

const API_URL = '/api/optimize';

export interface OptimizedPrompt {
  text: string;
  initialTokens: number;
  optimizedTokens: number;
  costSaved: number;
  suggestion: string;
  method?: 'rule-based' | 'llm';
}

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<OptimizedPrompt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleOptimize = async () => {
    setLoading(true);
    setResults([]);
    setError(null);
    setInfo(null);
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: input }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to optimize prompt');
      }
      setResults(data.optimizedPrompts || []);
      if ((data.optimizedPrompts?.length || 0) === 0 && data.message) {
        setInfo(data.message as string);
      }
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-950">
      <div className="w-full max-w-xl p-6 rounded-xl bg-gray-900 shadow-lg flex flex-col gap-6">
        <h1 className="text-2xl font-bold text-center mb-2 text-gray-100">Prompt Optimizer</h1>
        <textarea
          className="w-full min-h-[100px] rounded-lg p-3 bg-gray-800 text-gray-100 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none transition"
          placeholder="Enter your prompt here..."
          value={input}
          onChange={e => setInput(e.target.value)}
          disabled={loading}
        />
        <button
          className="w-full py-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
          onClick={handleOptimize}
          disabled={loading || !input.trim()}
        >
          {loading ? 'Optimizing...' : 'Optimize Prompt'}
        </button>
        <div className="flex flex-col gap-4 mt-2">
          {loading && (
            <div className="text-center text-gray-400 animate-pulse">Optimizing your prompt...</div>
          )}
          {error && (
            <div className="text-center text-red-400">{error}</div>
          )}
          {info && !loading && results.length === 0 && (
            <div className="text-center text-yellow-400">{info}</div>
          )}
          {!loading && results.length > 0 && (
            <div className="flex flex-col gap-4">
              {results.map((optPrompt, idx) => (
                <PromptCard key={idx} {...optPrompt} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default App;

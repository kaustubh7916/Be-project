import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface PromptCardProps {
  text: string;
  initialTokens: number;
  optimizedTokens: number;
  costSaved: number;
  suggestion: string;
  method?: 'rule-based' | 'llm';
}

const PromptCard: React.FC<PromptCardProps> = ({ text, initialTokens, optimizedTokens, costSaved, suggestion, method }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.03, boxShadow: '0 4px 32px 0 rgba(0,0,0,0.18)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="relative bg-gray-800 border border-gray-700 rounded-lg p-4 flex flex-col gap-2 group shadow-md transition"
    >
      <div className="flex items-center justify-between mb-1">
        <div className="text-xs uppercase tracking-wide text-gray-400">{method === 'rule-based' ? 'Rule-based' : 'LLM'}</div>
        <button
          onClick={handleCopy}
          className="p-2 rounded-md bg-gray-700 hover:bg-blue-600 text-gray-300 hover:text-white transition focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Copy prompt"
        >
          {copied ? (
            <span className="text-green-400 font-semibold text-xs">Copied!</span>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16h8a2 2 0 002-2V8a2 2 0 00-2-2H8a2 2 0 00-2 2v6a2 2 0 002 2z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 16v2a2 2 0 01-2 2H8a2 2 0 01-2-2v-2" />
            </svg>
          )}
        </button>
      </div>
      <div className="flex-1 text-gray-100 text-sm break-words mb-2">
        {text}
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-gray-400 mb-1">
        <span>Initial tokens: <span className="text-gray-200 font-semibold">{initialTokens}</span></span>
        <span>Optimized tokens: <span className="text-gray-200 font-semibold">{optimizedTokens}</span></span>
        <span>Cost saved: <span className="text-green-400 font-semibold">${costSaved}</span></span>
      </div>
      <div className="text-xs text-blue-400">Suggestion: <span className="text-gray-200">{suggestion}</span></div>
    </motion.div>
  );
};

export default PromptCard;

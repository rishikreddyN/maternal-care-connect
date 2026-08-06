import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';

import api from '../services/api';

export default function AIPregnancyAssistantPanel({ userName, profile }) {
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: `Hello ${userName?.split(' ')[0] || 'Mother'} 👋\nHow can I help you today?`,
      sources: [],
    },
  ]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const suggestedQuestions = [
    'Can I eat papaya?',
    'What foods should I avoid?',
    'What exercises are safe this week?',
    'What should I do if I miss my iron tablet?',
    'When should I visit the hospital?',
  ];

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const formatTrimesterText = (num) => {
    if (!num) return 'First';
    if (num === 1) return 'First';
    if (num === 2) return 'Second';
    if (num === 3) return 'Third';
    return `${num}th`;
  };

  const handleSendMessage = async (userQuestion) => {
    const q = userQuestion || input;
    if (!q || !q.trim() || loading) return;

    const cleanQuestion = q.trim();

    // 1. Append User Message locally (UI shows clean question)
    const userMsgObj = {
      id: Date.now().toString(),
      sender: 'user',
      text: cleanQuestion,
    };

    setMessages((prev) => [...prev, userMsgObj]);
    if (!userQuestion) setInput('');
    setLoading(true);

    // 2. Prepare Context-Injected Prompt for RAG
    const weekStr = profile?.pregnancy_week ? `Week ${profile.pregnancy_week}` : 'Not specified';
    const triStr = formatTrimesterText(profile?.trimester);
    const bgStr = profile?.blood_group || 'Not specified';
    const riskStr = profile?.is_high_risk
      ? (profile?.high_risk_conditions && profile.high_risk_conditions.length > 0
          ? profile.high_risk_conditions.join(', ')
          : 'High Risk')
      : 'None';

    const fullPrompt = `User Profile:
Week: ${weekStr}
Trimester: ${triStr}
Blood Group: ${bgStr}
High Risk: ${riskStr}

Question:
${cleanQuestion}`;

    try {
      // Call RAG Endpoint
      let response;
      try {
        // Primary call to RAG service directly
        response = await axios.post('http://127.0.0.1:8000/chat', { question: fullPrompt }, { timeout: 25000 });
      } catch (directErr) {
        // Fallback call to backend Express proxy (with auth headers)
        response = await api.post('/customer/ai/chat', { question: fullPrompt }, { timeout: 25000 });
      }

      const answerText = response?.data?.answer || 'Thank you for your question. Please consult your physician for personalized medical advice.';
      const sourcesList = response?.data?.sources || [];

      const aiMsgObj = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: answerText,
        sources: sourcesList,
      };

      setMessages((prev) => [...prev, aiMsgObj]);
    } catch (err) {
      console.error('RAG Service call error:', err);
      const errorMsgObj = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: 'AI Assistant is temporarily unavailable. Please try again in a moment.',
        sources: [],
        isError: true,
      };
      setMessages((prev) => [...prev, errorMsgObj]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Helper to format simple markdown bullet lists & linebreaks
  const renderFormattedText = (txt) => {
    if (!txt) return null;
    const lines = txt.split('\n');

    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        return (
          <li key={idx} className="ml-4 list-disc text-neutral-200 my-0.5">
            {trimmed.replace(/^[*•-]\s*/, '')}
          </li>
        );
      }
      return (
        <p key={idx} className={trimmed ? 'my-1' : 'h-2'}>
          {line}
        </p>
      );
    });
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 p-6 md:p-8 flex flex-col justify-between h-[580px] shadow-2xl relative">
      {/* Header */}
      <div className="pb-4 border-b border-neutral-800 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <h3 className="text-lg font-bold text-white tracking-tight">AI Pregnancy Assistant</h3>
          </div>
          <p className="text-[11px] font-mono text-neutral-400 mt-0.5">
            Powered by trusted WHO medical guidelines.
          </p>
        </div>
        <span className="px-2 py-0.5 bg-neutral-950 border border-neutral-800 text-[10px] font-mono text-neutral-400 uppercase">
          RAG Verified
        </span>
      </div>

      {/* Chat Messages Container */}
      <div className="flex-1 overflow-y-auto my-4 pr-1 space-y-4 font-sans text-xs text-white scrollbar-thin">
        {messages.map((msg) => (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[85%] p-3.5 leading-relaxed rounded-none ${
                msg.sender === 'user'
                  ? 'bg-white text-black font-medium'
                  : msg.isError
                  ? 'bg-neutral-950 border border-rose-500/40 text-rose-300'
                  : 'bg-neutral-950 border border-neutral-800 text-neutral-200'
              }`}
            >
              {renderFormattedText(msg.text)}

              {/* Sources Muted Badges */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-2 border-t border-neutral-800/80">
                  <p className="text-[10px] font-mono uppercase text-neutral-500 mb-1">Sources</p>
                  <div className="flex flex-wrap gap-1">
                    {msg.sources.map((src, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-neutral-900 border border-neutral-800 text-[10px] font-mono text-neutral-400 rounded-none"
                      >
                        • {src.document} {src.page ? `(p. ${src.page})` : ''}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <span className="text-[9px] font-mono text-neutral-500 mt-1 uppercase">
              {msg.sender === 'user' ? 'You' : 'AmmaCare AI'}
            </span>
          </motion.div>
        ))}

        {/* Loading Indicator */}
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center gap-2 bg-neutral-950 border border-neutral-800 p-3 max-w-[70%]"
          >
            <div className="w-2 h-2 bg-white rounded-full animate-ping"></div>
            <span className="text-xs font-mono text-neutral-400">AI is thinking...</span>
          </motion.div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Suggested Questions Chips */}
      <div className="py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-t border-neutral-800/80">
        {suggestedQuestions.map((q, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSendMessage(q)}
            className="px-2.5 py-1 bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-[11px] font-medium text-neutral-300 hover:text-white whitespace-nowrap transition-colors cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input Box */}
      <div className="pt-2 flex items-center gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows="1"
          placeholder="Ask a question about your pregnancy..."
          className="flex-1 bg-neutral-950 border border-neutral-800 px-3.5 py-2.5 text-white placeholder-neutral-500 text-xs focus:outline-none focus:border-white transition-colors resize-none"
        />
        <button
          type="button"
          onClick={() => handleSendMessage()}
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 bg-white hover:bg-neutral-200 text-black font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-40"
        >
          Send
        </button>
      </div>
    </div>
  );
}

import { ArrowUp, Loader2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { sendAIChatMessage } from '../services/aiService';
import type { AIMode, ChatMessage, ProjectData } from '../types/srs';
import { makeId } from '../utils/formatDate';

const SUGGESTED_PROMPTS = [
  'What requirements should I include?',
  'Security checklist',
  'Suggest extra features',
];

interface AIChatProps {
  project: ProjectData | null;
  aiMode: AIMode;
  initialPrompt?: string;
}

export function AIChat({ project, aiMode, initialPrompt }: AIChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Ask anything about requirements or scope${project ? ` for ${project.name}` : ''}.`,
      timestamp: new Date().toISOString(),
      source: aiMode,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
    }
  }, [initialPrompt]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setError('');
    setInput('');

    const userMsg: ChatMessage = {
      id: makeId('msg'),
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await sendAIChatMessage(trimmed, nextHistory, project, aiMode);
      setMessages((prev) => [
        ...prev,
        {
          id: makeId('msg'),
          role: 'assistant',
          content: res.reply,
          timestamp: new Date().toISOString(),
          source: res.source,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to get a response.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="flex h-[480px] flex-col rounded-2xl border border-[#EBEAE6] bg-white shadow-[0_8px_28px_rgba(9,25,47,0.04)] dark:border-slate-600/80 dark:bg-[#2A374C]">
      <div className="flex items-center justify-between border-b border-[#EBEAE6] px-5 py-3 dark:border-slate-600/80">
        <p className="text-xs font-semibold text-[#09192F] dark:text-white">
          {project ? project.name : 'AI Chat'}
        </p>
        <span className="text-[11px] font-medium text-[#8C93A0]">
          {aiMode === 'live' ? 'Live AI' : 'Offline'}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#09192F] text-white dark:bg-amber-500 dark:text-[#09192F]'
                  : 'border border-[#EBEAE6] bg-[#F7F7F5] text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-100'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#5B6472]">
            <Loader2 className="h-4 w-4 animate-spin text-[#F59E0B]" />
            <span>Thinking...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-700/70 dark:bg-red-900/40 dark:text-red-300">
            {error}
          </div>
        )}
      </div>

      <div className="border-t border-[#EBEAE6] p-4 dark:border-slate-600/80">
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(prompt)}
              className="rounded-lg border border-[#EBEAE6] bg-[#F7F7F5] px-2.5 py-1 text-xs font-medium text-[#5B6472] transition-colors hover:bg-[#EBEAE6] hover:text-[#09192F] dark:border-slate-500/75 dark:bg-slate-700 dark:text-slate-300"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask AI a question..."
            className="h-10 flex-1 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-4 text-sm text-[#09192F] focus:border-[#09192F]/35 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#09192F] text-white transition-colors hover:bg-[#132C4E] disabled:opacity-40 dark:bg-amber-500 dark:text-[#09192F]"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

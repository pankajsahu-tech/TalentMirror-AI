import React, { useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { askWorkforceCopilotApi } from '../../services/api';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface CopilotMessage {
  role: 'hr' | 'copilot';
  text: string;
}

export const HrWorkforceCopilotTab: React.FC = () => {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion('');
    setError(null);
    setMessages((prev) => [...prev, { role: 'hr', text: q }]);
    setLoading(true);
    try {
      const res = await askWorkforceCopilotApi(q);
      setMessages((prev) => [...prev, { role: 'copilot', text: res.answer }]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Copilot request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card tone="light" padding="lg" className="max-w-3xl space-y-4">
      <div className="flex items-center gap-2">
        <Bot className="h-5 w-5 text-electric-600" aria-hidden="true" />
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            HR Workforce Copilot
          </h3>
          <p className="text-xs text-slate-500">
            Strictly grounded in your live MongoDB organizational records. Never invents statistics.
          </p>
        </div>
      </div>

      <div className="min-h-[240px] max-h-[400px] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500">
            Ask a question such as: &ldquo;Which departments have available employees?&rdquo; or
            &ldquo;What project skill gaps currently exist in our organization?&rdquo;
          </p>
        ) : (
          messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-xl px-3.5 py-2.5 text-xs whitespace-pre-wrap ${
                m.role === 'hr'
                  ? 'ml-auto max-w-[80%] bg-electric-600 text-white'
                  : 'mr-auto max-w-[90%] border border-slate-200 bg-white text-slate-800'
              }`}
            >
              {m.text}
            </div>
          ))
        )}
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

      <form onSubmit={handleAsk} className="flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about your workforce skills, availability, or project gaps..."
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />
        <Button type="submit" isLoading={loading} rightIcon={<Send className="h-3.5 w-3.5" />}>
          Ask
        </Button>
      </form>
    </Card>
  );
};

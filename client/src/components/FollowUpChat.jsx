import { useState, useRef, useEffect } from 'react';
import ReviewMarkdown from './ReviewMarkdown.jsx';
import { streamChat } from '../api.js';

// Conversational follow-up about a completed review.
export default function FollowUpChat({ code, language, review }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function send(e) {
    e.preventDefault();
    const question = input.trim();
    if (!question || busy) return;

    const history = [...messages, { role: 'user', content: question }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);

    try {
      await streamChat({ code, language, review, messages: history }, (chunk) => {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: 'assistant',
            content: next[next.length - 1].content + chunk,
          };
          return next;
        });
      });
    } catch (err) {
      setMessages((prev) => {
        const next = [...prev];
        next[next.length - 1] = { role: 'assistant', content: `_Error: ${err.message}_` };
        return next;
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 border-t border-zinc-800 pt-5">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">
        Ask a follow-up
      </h3>

      <div className="space-y-3">
        {messages.map((m, i) => (
          <div
            key={i}
            className={
              m.role === 'user'
                ? 'ml-auto max-w-[85%] rounded-lg bg-orange-500/15 px-3 py-2 text-sm text-orange-100'
                : 'max-w-[90%] rounded-lg bg-zinc-800/60 px-3 py-2 text-sm'
            }
          >
            {m.role === 'assistant' ? (
              m.content ? (
                <ReviewMarkdown text={m.content} />
              ) : (
                <span className="text-zinc-500">…</span>
              )
            ) : (
              m.content
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. why is line 12 a bug?"
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-400 disabled:opacity-50"
        >
          {busy ? '…' : 'Ask'}
        </button>
      </form>
    </div>
  );
}

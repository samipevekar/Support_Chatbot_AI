import { useEffect, useMemo, useRef, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport, type UIMessage } from 'ai';
import { API_URL } from '../lib/config';
import { getChat } from '../lib/api';
import { ToolCard, isToolPart } from './ToolCard';

type Props = {
  userId: string;
  chatId: string;
  onActivity: () => void; // tells the sidebar to refresh after a reply
};

// 1) loads the saved messages for this chat
export function Chat({ userId, chatId, onActivity }: Props) {
  const [initial, setInitial] = useState<UIMessage[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setInitial(null);
    setLoadError(null);

    getChat(userId, chatId)
      .then(c => {
        if (!cancelled) setInitial(c.messages);
      })
      .catch(e => {
        if (!cancelled) setLoadError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [userId, chatId]);

  if (loadError) return <p className="error">Could not load chat: {loadError}</p>;
  if (!initial) return <p className="hint">Loading chat…</p>;

  return (
    <ChatView
      userId={userId}
      chatId={chatId}
      initialMessages={initial}
      onActivity={onActivity}
    />
  );
}

// 2) the chat UI itself
function ChatView({
  userId,
  chatId,
  initialMessages,
  onActivity,
}: Props & { initialMessages: UIMessage[] }) {
  const [input, setInput] = useState('');

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: `${API_URL}/api/chat`,
        headers: { 'x-user-id': userId },
        // send ONLY the chat id and the new message; the server has the history
        prepareSendMessagesRequest: ({ id, messages }) => ({
          body: { id, message: messages[messages.length - 1] },
        }),
      }),
    [userId],
  );

  const { messages, sendMessage, status, stop, error } = useChat({
    id: chatId,
    messages: initialMessages,
    transport,
  });

  const busy = status === 'submitted' || status === 'streaming';

  // when a reply finishes, refresh the sidebar (new title, new order)
  const wasBusy = useRef(false);
  useEffect(() => {
    if (busy) {
      wasBusy.current = true;
    } else if (wasBusy.current) {
      wasBusy.current = false;
      onActivity();
    }
  }, [busy, onActivity]);

  return (
    <div className="chat">
      <div className="messages">
        {messages.length === 0 && (
          <p className="hint">Try: "Where is order A1042?" or "What is your return policy?"</p>
        )}

        {messages.map(m => (
          <div key={m.id} className={`msg ${m.role}`}>
            <strong>{m.role === 'user' ? 'You' : 'Bot'}</strong>
            {m.parts.map((part, i) => {
              if (part.type === 'text') return <p key={i}>{part.text}</p>;
              if (isToolPart(part)) return <ToolCard key={part.toolCallId} part={part} />;
              return null;
            })}
          </div>
        ))}

        {status === 'submitted' && <p className="hint">Thinking…</p>}
        {error && <p className="error">Something went wrong: {error.message}</p>}
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          if (!input.trim() || busy) return;
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask about an order or a policy…"
        />
        {busy ? (
          <button type="button" onClick={() => stop()}>
            Stop
          </button>
        ) : (
          <button type="submit" disabled={!input.trim()}>
            Send
          </button>
        )}
      </form>
    </div>
  );
}
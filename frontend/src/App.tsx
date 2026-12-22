import { useCallback, useEffect, useState } from 'react';
import { UserPicker } from './components/UserPicker';
import { Sidebar } from './components/Sidebar';
import { Chat } from './components/Chat';
import { createChat, listChats, type ChatSummary } from './lib/api';

export default function App() {
  const [userId, setUserId] = useState('u1');
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // load the chat list whenever the user changes; open the newest chat
  useEffect(() => {
    let cancelled = false;
    setChats([]);
    setActiveId(null);
    setError(null);

    listChats(userId)
      .then(list => {
        if (cancelled) return;
        setChats(list);
        setActiveId(list[0]?.id ?? null);
      })
      .catch(e => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // refresh the list only (keeps the active chat)
  const refreshChats = useCallback(async () => {
    try {
      setChats(await listChats(userId));
    } catch (e) {
      console.error(e);
    }
  }, [userId]);

  async function handleNew() {
    try {
      const chat = await createChat(userId);
      setChats(prev => [{ id: chat.id, title: chat.title, updatedAt: new Date().toISOString() }, ...prev]);
      setActiveId(chat.id);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Support Chatbot</h1>
        <UserPicker userId={userId} onChange={setUserId} />
      </header>

      {error && <p className="error">{error}</p>}

      <div className="layout">
        <Sidebar chats={chats} activeId={activeId} onSelect={setActiveId} onNew={handleNew} />

        <main>
          {activeId ? (
            // key: switching chat or user mounts a fresh component
            <Chat key={`${userId}:${activeId}`} userId={userId} chatId={activeId} onActivity={refreshChats} />
          ) : (
            <p className="hint">Click "New chat" to start.</p>
          )}
        </main>
      </div>
    </div>
  );
}
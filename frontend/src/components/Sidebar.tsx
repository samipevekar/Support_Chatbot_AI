import type { ChatSummary } from '../lib/api';

type Props = {
  chats: ChatSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
};

export function Sidebar({ chats, activeId, onSelect, onNew }: Props) {
  return (
    <aside className="sidebar">
      <button className="new-chat" onClick={onNew}>
        + New chat
      </button>

      {chats.length === 0 && <p className="hint">No chats yet</p>}

      <ul>
        {chats.map(c => (
          <li key={c.id}>
            <button
              className={c.id === activeId ? 'chat-item active' : 'chat-item'}
              onClick={() => onSelect(c.id)}
              title={c.title}
            >
              {c.title}
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
import React, { useEffect, useRef, useState } from 'react';
import { Send, MessageCircle } from 'lucide-react';
import type { ChatMessage } from '../types';
import { FRAMES, REACTIONS } from '../data/catalog';
import { sfx } from '../lib/sfx';

interface RoomChatProps {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onReact: (emoji: string) => void;
  title?: string;
}

export const RoomChat: React.FC<RoomChatProps> = ({
  messages,
  onSend,
  onReact,
  title = 'Room Chat',
}) => {
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    sfx.click();
    onSend(trimmed);
    setText('');
  };

  return (
    <aside className="card chat-panel" aria-label={title}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MessageCircle size={18} color="var(--gold)" />
          <h3 style={{ fontSize: '1.08rem' }}>{title}</h3>
        </div>
        <span className="muted" style={{ fontSize: '0.78rem', fontWeight: 700 }}>
          Live
        </span>
      </div>

      <div className="chat-messages" ref={listRef}>
        {messages.length === 0 && (
          <p className="muted" style={{ fontSize: '0.88rem', textAlign: 'center', margin: 'auto 0' }}>
            Say hello or fire off a reaction!
          </p>
        )}
        {messages.map((m) => {
          const frame = FRAMES.find((f) => f.id === m.frameId) || FRAMES[0];
          return (
            <div
              key={m.id}
              className={`chat-bubble ${m.system ? 'system' : m.isMe ? 'me' : ''}`}
            >
              {!m.system && (
                <span
                  className="avatar-badge sm"
                  style={{ borderColor: frame.ring }}
                >
                  {m.avatar}
                </span>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                {!m.system && (
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: m.isMe ? 'var(--gold)' : 'var(--text-muted)' }}>
                    {m.name}
                  </div>
                )}
                <div style={{ fontSize: '0.9rem', wordBreak: 'break-word' }}>{m.text}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="emote-bar" role="group" aria-label="Quick reactions">
        {REACTIONS.map((em) => (
          <button
            key={em}
            type="button"
            className="emote-btn"
            onClick={() => {
              sfx.emote();
              onReact(em);
            }}
            aria-label={`React with ${em}`}
          >
            {em}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
        <input
          className="field"
          value={text}
          maxLength={200}
          placeholder="Message the room…"
          aria-label="Room chat message"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn btn-primary btn-sm" aria-label="Send message">
          <Send size={15} />
        </button>
      </form>
    </aside>
  );
};

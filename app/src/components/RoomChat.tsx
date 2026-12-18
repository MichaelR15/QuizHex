import React, { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '../types';
import { BrandIcon, type BrandIconName } from './BrandIcon';
import { sfx } from '../lib/sfx';

interface RoomChatProps {
  messages: ChatMessage[];
  onSend: (text: string) => void;
  onReact?: (wireEmoji: string) => void;
  title?: string;
  de?: boolean;
  compact?: boolean;
}

export const REACTION_SPECS: { wire: string; label: string; deLabel: string; icon: BrandIconName }[] = [
  { wire: '🔥', label: 'Fire', deLabel: 'Feuer', icon: 'flame' },
  { wire: '⚡', label: 'Clutch', deLabel: 'Stark', icon: 'bolt' },
  { wire: '🎉', label: 'Hype', deLabel: 'Jubel', icon: 'sparkle' },
  { wire: '👑', label: 'Crown', deLabel: 'Krone', icon: 'crown' },
  { wire: '👏', label: 'GG', deLabel: 'GG', icon: 'star' },
  { wire: '😱', label: 'Whoa', deLabel: 'Wow', icon: 'target' },
];

export const RoomChat: React.FC<RoomChatProps> = ({
  messages,
  onSend,
  onReact,
  title,
  de = false,
  compact = false,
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
    <aside
      className="card chat-panel"
      style={compact ? { height: 440 } : undefined}
      aria-label={title || (de ? 'Raum-Chat' : 'Room Chat')}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BrandIcon name="chat" size={18} />
          <h3 style={{ fontSize: '1.05rem' }}>{title || (de ? 'Live-Chat' : 'Room Chat')}</h3>
        </div>
        <span className="kicker" style={{ fontSize: '0.68rem' }}>
          LIVE
        </span>
      </div>

      <div className="chat-messages" ref={listRef}>
        {messages.length === 0 && (
          <p className="muted" style={{ fontSize: '0.86rem', textAlign: 'center', margin: 'auto 0' }}>
            {de ? 'Schreib eine Nachricht oder sende einen Jubel!' : 'Say hello, talk strategy, or send a crowd reaction!'}
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`chat-bubble ${m.system ? 'system' : m.isMe ? 'me' : ''}`}>
            {!m.system && (
              <span className="avatar-badge sm" title={m.name}>
                {m.name.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              {!m.system && (
                <div
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    color: m.isMe ? 'var(--green)' : 'var(--muted)',
                  }}
                >
                  {m.name}
                </div>
              )}
              <div style={{ fontSize: '0.88rem', wordBreak: 'break-word' }}>{m.text}</div>
            </div>
          </div>
        ))}
      </div>

      {onReact && (
        <div className="quips-bar" role="group" aria-label={de ? 'Reaktionen' : 'Crowd reactions'}>
          {REACTION_SPECS.map((rx) => (
            <button
              key={rx.wire}
              type="button"
              className="v62-chip"
              style={{ minHeight: 32, padding: '4px 9px', fontSize: '0.76rem' }}
              onClick={() => {
                sfx.emote();
                onReact(rx.wire);
              }}
            >
              <BrandIcon name={rx.icon} size={14} />
              <span>{de ? rx.deLabel : rx.label}</span>
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
        <input
          className="field"
          value={text}
          maxLength={200}
          placeholder={de ? 'Nachricht an den Raum…' : 'Message the room…'}
          aria-label="Room chat message"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="btn btn-accent btn-sm" aria-label="Send message">
          <BrandIcon name="arrow" size={16} />
        </button>
      </form>
    </aside>
  );
};

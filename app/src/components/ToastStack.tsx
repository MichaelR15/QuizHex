import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ToastItem } from '../types';

export const ToastStack: React.FC<{
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            className="toast-item"
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.94 }}
            style={{
              borderColor:
                t.tone === 'error'
                  ? '#e21b3c'
                  : t.tone === 'success'
                    ? '#26890c'
                    : 'var(--green)',
            }}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              style={{
                background: 'var(--soft)',
                border: '1px solid var(--line)',
                borderRadius: 8,
                padding: '2px 7px',
                cursor: 'pointer',
                fontWeight: 800,
                fontSize: '0.78rem',
                color: 'var(--muted)',
              }}
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

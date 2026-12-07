import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
  /** Optional single action, e.g. Undo. */
  action?: { label: string; run: () => void };
  tone: 'info' | 'error';
}

interface ToastState {
  toasts: Toast[];
  show: (t: Omit<Toast, 'id' | 'tone'> & { tone?: Toast['tone']; ms?: number }) => number;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: ({ ms, tone = 'info', ...t }) => {
    const id = nextId++;
    // One at a time keeps the screen calm; a new action replaces the old toast.
    set({ toasts: [{ ...t, tone, id }] });
    window.setTimeout(() => get().dismiss(id), ms ?? (t.action ? 7000 : 4000));
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

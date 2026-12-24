'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { localToday, type Quote } from '@/lib/book';
import { HAS_DATABASE } from '@/lib/database';
import { DEMO_MODE, DEMO_TODAY } from '@/lib/demo';
import type { Store } from '@/lib/store';
import { useBrowserBook } from '@/lib/use-browser-book';
import { useDatabaseBook } from '@/lib/use-database-book';
import { useDemoBook } from '@/lib/use-demo-book';

// Decided once, when the App is built. This is the line to change to keep the quotes somewhere else.
const useKept: () => Store = DEMO_MODE ? useDemoBook : HAS_DATABASE ? useDatabaseBook : useBrowserBook;

/** `who` is the account it belongs to: an undo must never run in the next person's book. */
type Message = { text: string; undo?: () => void; who: string };
type State = Store & { today: string; message: Message | null; who: string; say: (text: string, undo?: () => void) => void };
const Context = createContext<State | null>(null);

/** Holds the quotes for every screen, and the last message, which stays when the page changes. */
export function BookProvider({ children }: { children: ReactNode }) {
  const store = useKept();
  const [today, setToday] = useState('');
  const [message, setMessage] = useState<Message | null>(null);
  /** The signed-in account. Empty when signed out, or when there are no accounts. */
  const who = store.account?.email ?? '';
  // Someone else, or nobody, is here now: what the last person did is not theirs to see or undo.
  if (message && message.who !== who) setMessage(null);

  useEffect(() => {
    // Read after mount: the page is built once, long before the user's day is known.
    const day = () => setToday(DEMO_MODE ? DEMO_TODAY : localToday());
    day();
    document.addEventListener('visibilitychange', day);
    return () => document.removeEventListener('visibilitychange', day);
  }, []);

  const say = useCallback((text: string, undo?: () => void) => setMessage({ text, undo, who }), [who]);
  return <Context.Provider value={{ ...store, today, message, who, say }}>{children}</Context.Provider>;
}

export function useStore() {
  const state = useContext(Context);
  if (!state) throw new Error('useStore outside BookProvider');
  return state;
}

/** The open book and what can be done with it. Only for components inside <BookGate>. */
export function useBook() {
  const { book, today, who, update, replace, say } = useStore();
  if (!book) throw new Error('useBook outside BookGate');

  const put = (q: Quote) => update((b) => ({ ...b, quotes: [...b.quotes.filter((x) => x.id !== q.id), q] }));
  return {
    book, today, who, update, replace, say, put,
    /** Changes a quote and offers to take it back. */
    change: (before: Quote, after: Quote, text: string) => { put(after); say(text, () => put(before)); },
    remove: (q: Quote) => {
      update((b) => ({ ...b, quotes: b.quotes.filter((x) => x.id !== q.id) }));
      say(`הצעה ${q.number} נמחקה.`, () => put(q));
    },
  };
}

/** What just happened, with a way back. Stays in view on a long page. */
export function Notice() {
  const { message, say } = useStore();
  return (
    <div className="notice" data-shown={message?.text ? true : undefined}>
      <p role="status">{message?.text}</p>
      {message?.undo && <button type="button" className="secondary" onClick={() => { message.undo!(); say('בוטל.'); }}>ביטול</button>}
      {message?.text && <button type="button" className="icon" aria-label="סגירת ההודעה" title="סגירה" onClick={() => say('')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
    </div>
  );
}

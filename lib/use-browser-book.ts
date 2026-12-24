import { useCallback, useEffect, useState } from 'react';
import { emptyBook, isEmpty, parseBook, type Book } from './book';
import type { Store } from './store';

const KEY = 'price-quote-tracker';

/** The book this browser holds, or null when there is none, it is empty, or it can not be read. */
export function bookInBrowser(): Book | null {
  try {
    const read = parseBook(localStorage.getItem(KEY) ?? '');
    return read && !isEmpty(read) ? read : null;
  } catch {
    return null;
  }
}

/** After it was copied to an account, or everything was deleted. */
export function forgetBookInBrowser() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Storage is blocked, so there is nothing in it.
  }
}

/** Keeps the book in this browser only. Works with nothing to set up. */
export function useBrowserBook(): Store {
  const [book, setBook] = useState<Book | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  /** What was found when it could not be read. Nothing is written while this is set. */
  const [damaged, setDamaged] = useState<string | null>(null);

  const load = useCallback(() => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch {
      setUnsaved(true);
    }
    const read = raw === null ? emptyBook() : parseBook(raw);
    // Never write over something we could not read: it may be the only copy.
    setDamaged(read ? null : raw);
    if (read) setBook(read);
  }, []);

  useEffect(() => {
    // Read after mount: the page is built once, long before the user's data is known.
    load();
    const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) load(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [load]);

  const save = (next: Book) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
      setUnsaved(false);
    } catch {
      setUnsaved(true);
    }
  };
  const update = (change: (l: Book) => Book) => {
    if (!book || damaged !== null) return;
    const next = change(book);
    setBook(next);
    save(next);
  };

  return {
    book: damaged === null ? book : null,
    closed: damaged !== null ? { why: 'damaged', raw: damaged } : book ? null : { why: 'loading' },
    update,
    replace: (next) => update(() => next),
    unsaved,
    retry: () => { if (book) save(book); },
  };
}

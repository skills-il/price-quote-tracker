import type { Book } from './book';

/** Why the book is not open. The screens for these are in components/book-gate.tsx. */
export type Closed =
  | { why: 'loading' | 'sign-in' | 'create-owner' | 'not-member' | 'unreachable' | 'not-configured' }
  | { why: 'damaged'; raw: string };

/**
 * What every way of keeping the book gives the screens. There are three: lib/use-demo-book.ts,
 * lib/use-browser-book.ts and lib/use-database-book.ts. To keep the book somewhere else, write a
 * fourth one and choose it in components/book-provider.tsx. No screen has to change.
 */
export type Store = {
  /** The open book, or null while `closed` says why not. */
  book: Book | null;
  closed: Closed | null;
  update: (change: (b: Book) => Book) => void;
  /** Puts this book in place of everything, also of what another device added meanwhile. */
  replace: (next: Book) => void;
  /** True when what is on the screen could not be saved. */
  unsaved: boolean;
  /** Tries again to read or to save. */
  retry: () => void;
  /** Only with a database. */
  account?: {
    email: string;
    signOut: () => Promise<void>;
    /** A book left in this browser from before the database was connected. */
    inBrowser: Book | null;
    /** Adds that book to the account, then removes it from this browser. */
    copyFromBrowser: () => void;
  };
};

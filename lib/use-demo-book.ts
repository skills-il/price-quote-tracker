import { useState } from 'react';
import { demoBook } from './demo';
import type { Book } from './book';
import type { Store } from './store';

/** Sample data in memory. Reloading the page brings it back, and nothing is stored. */
export function useDemoBook(): Store {
  const [book, setBook] = useState<Book>(demoBook);
  return { book, closed: null, unsaved: false, retry: () => {}, update: (change) => setBook(change), replace: setBook };
}

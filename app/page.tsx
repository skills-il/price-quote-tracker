import { BookGate } from '@/components/book-gate';
import { DataLabel } from '@/components/data-label';
import { Home } from '@/components/home';
import { HAS_DATABASE, STORED_IN } from '@/lib/database';

export default function HomePage() {
  return (
    <>
      <BookGate><Home /></BookGate>
      <DataLabel personal={['client_name', 'phone', 'address', 'business_id', ...(HAS_DATABASE ? ['email'] : [])]} storedIn={STORED_IN} />
    </>
  );
}

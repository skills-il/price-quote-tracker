import type { Status } from './book.ts';

export const STATUS: Record<Status, string> = { draft: 'טיוטה', sent: 'מחכה לתשובה', won: 'אושרה', lost: 'לא אושרה' };

'use client';

import { useState } from 'react';
import { DEMO_MODE } from '@/lib/demo';
import { waNumber } from '@/lib/message';

type Props = { phone: string; text: string; label: string; onOpen: () => void };

/**
 * Opens WhatsApp with the message written. The user reads it there and sends it. Without a full
 * number WhatsApp asks who to send it to. The demo shows the message instead: its clients are invented.
 */
export function WhatsApp({ phone, text, label, onOpen }: Props) {
  const [shown, setShown] = useState(false);
  if (!DEMO_MODE) {
    return <a className="button primary" href={`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" onClick={onOpen}>{label}</a>;
  }
  return (
    <>
      <button type="button" className="primary" aria-expanded={shown} onClick={() => setShown(!shown)}>{label}</button>
      {shown && (
        <div className="preview">
          <p><strong>בהדגמה לא נפתח וואטסאפ. זו ההודעה שהייתה מחכה שם לשליחה שלכם</strong></p>
          <p className="bubble">{text}</p>
        </div>
      )}
    </>
  );
}

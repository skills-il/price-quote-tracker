---
name: price-quote-tracker
description: כותבים הצעת מחיר, שולחים ללקוח PDF או הודעה בוואטסאפ, ורואים כל יום למי כדאי להתקשר כי עוד לא ענה.
name_en: Price Quote Tracker
description_en: |
  Write a price quote in Hebrew, send it to your client, and see every day who has not answered yet.

  - Pick a client and items from your own price list. VAT, discount and total are worked out for you.
  - Download the quote as a PDF, or open WhatsApp with the message already written. You read it and send it yourself.
  - A tape measure of days shows how long each quote has been waiting, and the app tells you who to call today.
  - Quotes that are about to expire come first, and can be extended in one click.

  A quote is not an invoice or a receipt, and this app does not issue either.

  Your data is kept in a database in your own account, behind a password. You can also run it without a database, and then it stays only in your browser.

  The app itself is in Hebrew. The demo shows sample data only and saves nothing you enter.
license: MIT
template: skills-il/app-template@1
stack: nextjs
deploy:
  env:
    - name: SETUP_CODE
      description: "קוד הקמה. בוחרים אותו לבד, 8 תווים לפחות. הוא מוודא שרק אתם תוכלו ליצור את החשבון בעותק שלכם. תצטרכו אותו פעם אחת, בכניסה הראשונה, אז שמרו אותו"
      required: true
    - name: NEXT_PUBLIC_SUPABASE_URL
      description: "Supabase project address. Filled in by Vercel when Supabase is connected."
      required: false
    - name: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
      description: "Supabase public key. Filled in by Vercel."
      required: false
    - name: SUPABASE_SECRET_KEY
      description: "Supabase secret key, server only. Creates the owner's account. Filled in by Vercel."
      required: false
    - name: POSTGRES_URL_NON_POOLING
      description: "Database address, server only. Creates the tables on deploy. Filled in by Vercel."
      required: false
  integrations: [supabase]
demo:
  url: https://price-quote-tracker.vercel.app
  mode: sample-data
rules: file
legal_domain: general
category: accounting
data:
  personal: [client_name, phone, address, business_id, email]
  stored_in: user-database
egress: []
---

# מעקב הצעות מחיר

כותבים הצעת מחיר, שולחים אותה, ולא שוכחים לחזור ללקוח. ההצעות נשמרות במסד נתונים בחשבון שלכם, עם כניסה בסיסמה. אפשר גם בלי מסד נתונים, ואז הן נשמרות בדפדפן.

## מה היא עושה

- כותבת הצעת מחיר עם לקוח, שורות מהמחירון שלכם, הנחה ומע״מ, ומחשבת את הסכום.
- מכינה PDF בעברית, או פותחת וואטסאפ עם ההודעה כתובה. אתם קוראים ושולחים.
- מראה על סרט מדידה כמה ימים כל הצעה מחכה, ואומרת למי כדאי להתקשר היום.
- מתריעה לפני שהתוקף של הצעה נגמר, ומאריכה אותו בלחיצה.

ההצעה אינה חשבונית ואינה קבלה, והאפליקציה לא מנפיקה כאלה.

## למי היא מיועדת

לבעלי מקצוע ולעסקים קטנים ששולחים הצעות מחיר ומאבדים עבודות כי שכחו לחזור ללקוח.

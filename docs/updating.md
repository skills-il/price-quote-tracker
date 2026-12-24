# לעדכן עותק שהקמתם

העותק שלכם נשאר כמו שהיה ביום שהקמתם אותו. שום דבר לא משתנה בו לבד, וזה גם אומר ששיעור מע״מ חדש
או תיקון לא מגיעים אליו לבד. כדי לקבל התראה כשיש גרסה חדשה, שמרו את האפליקציה
[ב-Skills IL](https://agentskills.co.il).

**לפני כל עדכון הורידו גיבוי**, בעמוד "הגדרות". העדכון משנה את הקוד, לא את ההצעות שכתבתם.

## רק שיעור מע״מ חדש

בלי מסוף ובלי סוכן, בדפדפן:

1. פתחו את [rules.json שלנו](https://github.com/skills-il/price-quote-tracker/blob/main/rules.json) ובדקו שהשיעור החדש מופיע בו. אם לא, עוד לא עדכנו.
2. העתיקו את כל התוכן (כפתור ההעתקה מעל הקובץ).
3. פתחו את `rules.json` במאגר שלכם ב-GitHub, לחצו על העיפרון, מחקו הכול, הדביקו, ולחצו Commit changes.
4. Vercel מפרסם מחדש לבד. אחרי כמה דקות פתחו את ההגדרות ובדקו שהשיעור החדש מופיע.

## גרסה חדשה שלמה

אם שיניתם משהו בעותק, הדרך הבטוחה היא עם סוכן קוד (Claude Code, Cursor, Codex) שפתוח על המאגר שלכם.
תנו לו את הבקשה "Update my copy" מתוך [PROMPTS.md](../PROMPTS.md). הוא משווה, מספר לכם מה חדש, ושומר על
השינויים שלכם. הטבלאות במסד הנתונים מתעדכנות לבד בפרסום הבא.

### For the coding agent

A copy made by Vercel shares no history with this repository, so a plain merge does not work.

1. Clone the original next to the copy. The copy's version is in its `package.json`; find that tag in the original.
2. Compare the original's old tag with its newest one, and apply that difference to the copy on a new branch. Where the owner changed the same lines, ask them.
3. Never edit a migration that already ran, and never delete one. New files in `supabase/migrations/` run by themselves on the next deploy.
4. Run every test in docs/changing.md. Report in Hebrew, and push only after the owner agrees.

# System Design – ExpenseTracker

## Design Alternatives – חלופות תכנון

במסגרת תכנון מערכת ExpenseTracker נבחנו שתי חלופות אפשריות למימוש המערכת.

### חלופה א׳ – Client-Side Architecture

בחלופה זו, המערכת פועלת בצד הלקוח בלבד באמצעות HTML, CSS ו-JavaScript. הנתונים נשמרים בדפדפן באמצעות Local Storage.

**יתרונות:**
- פיתוח פשוט ומהיר.
- אין צורך בהקמת שרת.
- מורכבות טכנולוגית נמוכה.

**חסרונות:**
- הנתונים נשמרים בדפדפן בלבד.
- הנתונים עלולים להימחק בעת ניקוי נתוני הדפדפן.
- יכולת הרחבה מוגבלת.
- אין שימוש במסד נתונים מרכזי.

### חלופה ב׳ – Three-Tier Architecture

בחלופה זו, המערכת מחולקת לשלוש שכבות:

- Presentation Layer – ממשק המשתמש באמצעות HTML, CSS ו-JavaScript.
- Application Layer – לוגיקת המערכת באמצעות Node.js ו-Express.
- Data Layer – שמירת הנתונים באמצעות SQLite.

**יתרונות:**
- הפרדה ברורה בין רכיבי המערכת.
- שמירת נתונים במסד נתונים.
- תחזוקה ובדיקות נוחות יותר.
- אפשרות להרחבת המערכת בעתיד.

**חסרונות:**
- מורכבות פיתוח גבוהה יותר.
- צורך בתקשורת בין הלקוח לשרת.
- זמן פיתוח ואינטגרציה ארוך יותר.

### השוואה בין החלופות

| קריטריון | חלופה א׳ | חלופה ב׳ |
|---|---|---|
| מורכבות הפיתוח | נמוכה | בינונית |
| שמירת נתונים | Local Storage | SQLite |
| זמן פיתוח | קצר | ארוך יותר |
| יכולת הרחבה | מוגבלת | גבוהה |
| התאמה לדרישות הפרויקט | חלקית | גבוהה |

### החלופה המומלצת

החלופה המומלצת היא Three-Tier Architecture, מכיוון שהיא מתאימה לדרישות מערכת ExpenseTracker ולשמירת ההוצאות במסד נתונים.

הפרדת המערכת לשכבות מאפשרת חלוקת אחריות ברורה, ביצוע חישובים בצד השרת, בדיקות נוחות והרחבת המערכת בעתיד.

## Decision and Task Allocation – החלטות וחלוקת משימות

### החלטות תכנוניות

- הארכיטקטורה המומלצת היא Three-Tier Architecture.
- ממשק המשתמש יפותח באמצעות HTML, CSS ו-JavaScript.
- צד השרת יפותח באמצעות Node.js ו-Express.
- הנתונים יישמרו במסד נתונים SQLite.
- גרסת ה-MVP תתמקד בהוספת הוצאות, סינון לפי חודש וחישוב סיכומי הוצאות לפי קטגוריות.

### חלוקת משימות בין חברות הצוות

**בראאה:**
- Proposal
- README
- UI Sketch
- System Architecture
- Design Pattern
- AI Usage Documentation

**דניה:**
- Requirements
- User Stories
- Central User Story
- Acceptance Tests
- Use Case
- Backlog
- Use Case Diagram

**שפאעה:**
- Design Alternatives
- Decision and Task Allocation
- Class Diagram

- Sequence Diagram
- איחוד וארגון מסמך System Design

### אחריות משותפת

- העלאת התוצרים ל-GitHub באמצעות החשבונות האישיים.
- בדיקה משותפת של התאמת התוצרים לדרישות המרצה.
- סיוע הדדי ושמירה על חלוקת עבודה הוגנת.
- בדיקת תקינות הקבצים והקישורים לפני ההגשה.
- הגשה אישית הכוללת קישור ל-Commit הסופי ושמות חברות הצוות שתרמו להגשה.
## Class Diagram – תרשים מחלקות

![Class Diagram](class-diagram.png.png)

[Editable Class Diagram](class-diagram%20%282%29.drawio)

## Sequence Diagram - תרשים רצף

תרשים הרצף מתאר את תהליך הוספת הוצאה חדשה למערכת, החל מהזנת פרטי ההוצאה על ידי המשתמש, דרך בדיקת תקינות הנתונים ועד לשמירת ההוצאה במסד הנתונים.

התרשים מציג שני תרחישים: נתונים תקינים ונתונים לא תקינים.

![Sequence Diagram](sequence%20diagram-__.drawio.png)

[Editable Sequence Diagram](sequence%20diagram.drawio)

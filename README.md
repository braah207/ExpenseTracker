# ExpenseTracker
Personal Expense tracking system 

ExpenseTracker

תיאור הפרויקט

ExpenseTracker היא מערכת אינטרנטית לניהול ומעקב אחר הוצאות אישיות, המאפשרת למשתמשים להזין הוצאות, לצפות בסיכום חודשי ולהבין את חלוקת ההוצאות לפי קטגוריות.

המערכת מפותחת במסגרת הקורס שיטות לפיתוח תוכנה.

## חברות הצוות

- בראאה אבו אחמד 
- דאניא גאבר 
- שפאעה סלימאן 

## מטרת הפרויקט

לספק למשתמשים כלי פשוט ונוח למעקב אחר הוצאותיהם האישיות, להבנת הרגלי הצריכה ולזיהוי הקטגוריה שבה הוציאו את סכום הכסף הגבוה ביותר.

## קהל היעד

- סטודנטים
- צעירים
- אנשים המעוניינים לעקוב אחר הוצאותיהם האישיות

## MVP – Minimum Viable Product

גרסת המערכת הראשונה תכלול:

- הוספת הוצאה הכוללת סכום, תאריך וקטגוריה.
- שמירת הוצאות במסד נתונים.
- הצגת רשימת ההוצאות.
- סינון הוצאות לפי חודש.
- חישוב סך ההוצאות החודשי.
- הצגת סיכום הוצאות לפי קטגוריות.
- זיהוי הקטגוריה בעלת סכום ההוצאות הגבוה ביותר.
- אימות תקינות הנתונים.

## Central User Story

כמשתמש, אני רוצה להזין הוצאה הכוללת סכום, תאריך וקטגוריה ולראות כיצד היא משפיעה על הסיכום החודשי, כדי שאוכל לעקוב אחר הוצאותיי ולהבין את חלוקתן.

## טכנולוגיות מוצעות

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js, Express |
| Database | SQLite |
| Version Control | Git, GitHub |
| Project Management | GitHub Projects |
| UML Diagrams | Draw.io |

## מסמכי הפרויקט – Project Documentation

### Part 1 – Proposal and Scope

- [Project Proposal](docs/01-proposal.md)


## Part 2 – Requirements

- [System Requirements](https://github.com/braah207/ExpenseTracker/blob/dania-practice/docs/03-requirements.md)

### Part 3 – System Design

- [System Architecture & Design Pattern](docs/Design%20Pattern%20%26System%20Architecture.docx)

- [UI Sketch](docs/ui-sketch.png)

### UML Diagrams

- [Sequence Diagram – תרשים רצף](https://github.com/braah207/ExpenseTracker/blob/main/docs/sequence%20diagram-__.drawio.png)
- [Use Case Diagram](https://github.com/braah207/ExpenseTracker/blob/dania-practice/docs/diagrams/use-case.svg)
- [Class Diagram – תרשים מחלקות](https://github.com/braah207/ExpenseTracker/blob/main/docs/class-diagram.png.png)
### Additional Documentation

- [AI Usage Documentation](docs/ai-usage.md)
- [Project Backlog](https://github.com/braah207/ExpenseTracker/projects)

## מדדי הצלחה

- לפחות 90% מתרחישי הבדיקה יסתיימו בהצלחה.
- החישובים הכספיים יתאימו לתוצאות הצפויות.
- לפחות ארבעה מתוך חמישה משתמשים יצליחו לזהות את הקטגוריה בעלת סכום ההוצאות הגבוה ביותר ללא עזרה.

## שימוש בכלי AI

במהלך הפרויקט נעשה שימוש בכלי AI לצורך למידה, תכנון, תיעוד, סיוע בפיתוח והצעת תרחישי בדיקה.

תוצרי AI ייבדקו על ידי חברות הצוות מול דרישות המערכת לפני שילובם בפרויקט.

לא ישולב AI Agent במערכת עצמה בגרסת ה-MVP.

## פרטיות ואבטחת מידע

המערכת תיבדק באמצעות נתונים פיקטיביים בלבד, ללא שימוש בפרטי בנק או במידע פיננסי אישי ורגיש.

## סטטוס הפרויקט – Project Status

הפרויקט נמצא בשלב הגדרת הדרישות, תכנון המערכת והכנת מסמכי הגשת האמצע.

הפיתוח, האינטגרציה והבדיקות יתבצעו בשלבים הבאים.

## Future Development

- גרפים מתקדמים.
- השוואת הוצאות בין חודשים.
- הגדרת תקציב חודשי.
- התראות על חריגה מהתקציב.
- קטגוריות מותאמות אישית.

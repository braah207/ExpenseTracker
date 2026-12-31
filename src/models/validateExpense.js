'use strict';

const fields = new Set(['amountAgorot', 'date', 'categoryId']);
const defaultIds = Object.freeze([1, 2, 3, 4, 5]);

function validDate(value) {
    if (typeof value !== 'string' || value.length !== 10 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) {
        return false;
    }
    const parsed = new Date(value + 'T00:00:00.000Z');
    return Number.isFinite(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value;
}

// The caller supplies category IDs from a trusted source, never from the request.
function validateExpense(input, categoryIds = defaultIds) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
        return { field: 'body', message: 'יש לשלוח פרטי הוצאה תקינים' };
    }
    if (Object.hasOwn(input, 'userId')) {
        return { field: 'userId', message: 'זהות המשתמש נקבעת לפי ההתחברות' };
    }
    if (Object.keys(input).some(key => !fields.has(key))) {
        return { field: 'body', message: 'נשלח שדה שאינו מותר' };
    }
    if (!Object.hasOwn(input, 'amountAgorot') ||
        !Number.isSafeInteger(input.amountAgorot) || input.amountAgorot <= 0) {
        return { field: 'amountAgorot', message: 'יש להזין סכום חיובי באגורות שלמות' };
    }
    if (!Object.hasOwn(input, 'date') || !validDate(input.date)) {
        return { field: 'date', message: 'יש להזין תאריך תקין' };
    }
    if (!Object.hasOwn(input, 'categoryId') ||
        !Number.isSafeInteger(input.categoryId) ||
        !categoryIds.includes(input.categoryId)) {
        return { field: 'categoryId', message: 'יש לבחור קטגוריה מוכרת' };
    }
    return null;
}

module.exports = { validateExpense };
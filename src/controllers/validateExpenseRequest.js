'use strict';

const { validateExpense } = require('../models/validateExpense');

// Mount on the add-expense route after authentication and JSON parsing.
function validateExpenseRequest(req, res, next) {
    const error = Object.hasOwn(req.query, 'userId')
        ? { field: 'userId', message: 'אין לשלוח מזהה משתמש בבקשה' }
        : validateExpense(req.body);
    if (error) {
        return res.status(400).json(error);
    }

    const { amountAgorot, date, categoryId } = req.body;
    res.locals.expense = { amountAgorot, date, categoryId };
    return next();
}

module.exports = { validateExpenseRequest };
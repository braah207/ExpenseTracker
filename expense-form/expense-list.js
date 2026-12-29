const expenses = [];

const categoryNames = {
    1: "מזון",
    2: "תחבורה",
    3: "קניות",
    4: "בילוי",
    5: "אחר"
};

function renderExpenses() {
    const list = document.getElementById("expensesList");
    const table = document.getElementById("expensesTable");
    const empty = document.getElementById("emptyExpenses");

    list.replaceChildren();

    empty.hidden = expenses.length > 0;
    table.hidden = expenses.length === 0;

    for (const expense of expenses) {
        const row = list.insertRow();

        row.insertCell().textContent =
            (expense.amountAgorot / 100).toFixed(2) + " ₪";

        row.insertCell().textContent = expense.date;

        row.insertCell().textContent =
            categoryNames[expense.categoryId];
    }
}

function addExpenseToList(expense) {
    expenses.push(expense);
    renderExpenses();
}

document.addEventListener("accountChanged", function () {
    expenses.length = 0;
    renderExpenses();
});

renderExpenses();
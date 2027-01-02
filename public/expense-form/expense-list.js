// JavaScript source code
const monthFilter = document.getElementById("monthFilter");
const expensesTable = document.getElementById("expensesTable");
const expensesList = document.getElementById("expensesList");

const loadingExpenses = document.getElementById("loadingExpenses");
const emptyExpenses = document.getElementById("emptyExpenses");
const expensesError = document.getElementById("expensesError");
const categoryNames = {
    1: "מזון",
    2: "תחבורה",
    3: "קניות",
    4: "בילוי",
    5: "אחר"
};
function renderExpenses(expenses) {
    expensesList.replaceChildren();

    for (const expense of expenses) {
        const row = expensesList.insertRow();

        row.insertCell().textContent =
            (expense.amountAgorot / 100).toFixed(2) + " ₪";

        row.insertCell().textContent = expense.date;

        row.insertCell().textContent =
            categoryNames[expense.categoryId];
    }

    expensesTable.hidden = expenses.length === 0;
    emptyExpenses.hidden = expenses.length !== 0;
}
async function fetchExpenses(month) {
    const response = await fetch(
        `/api/expenses?month=${encodeURIComponent(month)}`
    );

    if (!response.ok) {
        const error = new Error(`HTTP ${response.status}`);
        error.status = response.status;
        throw error;
    }
    return await response.json();
}
function setListState(state) {
    loadingExpenses.hidden = state !== "loading";
    emptyExpenses.hidden = state !== "empty";
    expensesError.hidden = state !== "error";
    expensesTable.hidden = state !== "ready";
}
let latestRequestId = 0;
async function loadExpenses() {
    const requestId = ++latestRequestId;
    const month = monthFilter.value;

    expensesList.replaceChildren();
    setListState("idle");

    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        return;
    }

    setListState("loading");

    try {
        const expenses = await fetchExpenses(month);

        if (requestId !== latestRequestId) return;
        if (!Array.isArray(expenses) || expenses.some(expense =>
            !expense ||
            !Number.isSafeInteger(expense.amountAgorot) ||
            expense.amountAgorot <= 0 ||
            typeof expense.date !== "string" ||
            !expense.date.startsWith(month + "-") ||
            !Object.hasOwn(categoryNames, expense.categoryId)
        )) {
            throw new Error("Invalid expense data");
        }

        renderExpenses(expenses);
        setListState(expenses.length ? "ready" : "empty");
    } catch (error) {
        console.error(error);
        if (requestId !== latestRequestId) return;

        expensesList.replaceChildren();

        if (error.status === 401) {
            ++latestRequestId;
            monthFilter.value = "";
            expensesError.textContent = "יש להתחבר מחדש.";
        } else {
            expensesError.textContent = "טעינת ההוצאות נכשלה.";
        }

        setListState("error");
    }
}
monthFilter.addEventListener("change", loadExpenses);
document.addEventListener("accountChanged", function () {
    ++latestRequestId;
    expensesList.replaceChildren();
    monthFilter.value = "";
    setListState("idle");
});
document.getElementById("reloadExpenses")
    .addEventListener("click", loadExpenses);
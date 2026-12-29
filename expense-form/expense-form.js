const form = document.getElementById("expenseForm");
const amount = document.getElementById("amount");
const date = document.getElementById("date");
const category = document.getElementById("category");

function clearErrors() {
    for (const field of [amount, date, category]) {
        document.getElementById(field.id + "Error").textContent = "";
        field.removeAttribute("aria-invalid");
    }
}

function showError(field, message) {
    document.getElementById(field.id + "Error").textContent = message;
    field.setAttribute("aria-invalid", "true");
}

function convertToAgorot(value) {
    if (!/^\d+(\.\d{1,2})?$/.test(value)) {
        return null;
    }

    const [whole, fraction = ""] = value.split(".");
    const result =
        Number(whole) * 100 +
        Number(fraction.padEnd(2, "0"));

    if (!Number.isSafeInteger(result) || result <= 0) {
        return null;
    }

    return result;
}

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const parsed = new Date(value + "T00:00:00Z");

    return !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === value;
}

function mockSaveExpense(expense) {
    console.log("Mock expense:", expense);
    addExpenseToList(expense);
    resetExpenseForm();
}

function resetExpenseForm() {
    form.reset();
    clearErrors();
}

form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearErrors();

    let valid = true;

    const amountAgorot =
        convertToAgorot(amount.value.trim());

    if (amountAgorot === null) {
        showError(
            amount,
            "יש להזין סכום גדול מאפס עם עד שתי ספרות אחרי הנקודה"
        );
        valid = false;
    }

    if (!isValidDate(date.value)) {
        showError(date, "יש להזין תאריך תקין");
        valid = false;
    }

    const categoryId = Number(category.value);

    if (![1, 2, 3, 4, 5].includes(categoryId)) {
        showError(category, "יש לבחור קטגוריה");
        valid = false;
    }

    if (!valid) {
        form.querySelector('[aria-invalid="true"]').focus();
        return;
    }

    const expense = {
        amountAgorot: amountAgorot,
        date: date.value,
        categoryId: categoryId
    };

    mockSaveExpense(expense);
});

document.addEventListener(
    "accountChanged",
    resetExpenseForm
);
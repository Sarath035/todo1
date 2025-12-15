// ========= Storage keys =========
    const LS_KEY = "income_expense_entries_v1";

    // ========= State =========
    let entries = [];
    let currentFilter = "all";

    // ========= DOM =========
    const entryList = document.getElementById("entryList");
    const emptyState = document.getElementById("emptyState");
    const totalIncomeEl = document.getElementById("totalIncome");
    const totalExpensesEl = document.getElementById("totalExpenses");
    const netBalanceEl = document.getElementById("netBalance");

    const form = document.getElementById("entryForm");
    const typeInput = document.getElementById("type");
    const amountInput = document.getElementById("amount");
    const dateInput = document.getElementById("date");
    const descriptionInput = document.getElementById("description");
    const entryIdInput = document.getElementById("entryId");

    const resetBtn = document.getElementById("resetBtn");
    const clearAllBtn = document.getElementById("clearAllBtn");

    // ========= Utils =========
    const fmtCurrency = (n) => {
      const value = Number(n || 0);
      // Format in INR by default. Change 'en-IN' or currency as needed.
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value);
    };

    const todayISO = () => {
      const d = new Date();
      const pad = (x) => String(x).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    };

    const saveToLS = () => {
      localStorage.setItem(LS_KEY, JSON.stringify(entries));
    };

    const loadFromLS = () => {
      try {
        const raw = localStorage.getItem(LS_KEY);
        entries = raw ? JSON.parse(raw) : [];
      } catch (e) {
        entries = [];
      }
    };

    const clearForm = () => {
      entryIdInput.value = "";
      typeInput.value = "income";
      amountInput.value = "";
      dateInput.value = "";
      descriptionInput.value = "";
    };

    // ========= CRUD =========
    const createEntry = ({ type, amount, date, description }) => {
      const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
      const entry = {
        id,
        type, // "income" | "expense"
        amount: Number(amount),
        date: date || todayISO(),
        description: description.trim(),
        createdAt: Date.now(),
      };
      entries.push(entry);
      saveToLS();
      render();
    };

    const updateEntry = (id, patch) => {
      const idx = entries.findIndex((e) => e.id === id);
      if (idx >= 0) {
        entries[idx] = { ...entries[idx], ...patch };
        saveToLS();
        render();
      }
    };

    const deleteEntry = (id) => {
      entries = entries.filter((e) => e.id !== id);
      saveToLS();
      render();
    };

    const clearAll = () => {
      if (confirm("This will delete all entries. Continue?")) {
        entries = [];
        saveToLS();
        render();
      }
    };

    // ========= Rendering =========
    const computeTotals = () => {
      let income = 0;
      let expense = 0;
      for (const e of entries) {
        if (e.type === "income") income += e.amount;
        else expense += e.amount;
      }
      return { income, expense, balance: income - expense };
    };

    const applyFilter = (list) => {
      if (currentFilter === "all") return list.slice().sort((a, b) => b.createdAt - a.createdAt);
      return list
        .filter((e) => e.type === currentFilter)
        .sort((a, b) => b.createdAt - a.createdAt);
    };

    const renderTotals = () => {
      const { income, expense, balance } = computeTotals();
      totalIncomeEl.textContent = fmtCurrency(income);
      totalExpensesEl.textContent = fmtCurrency(expense);
      netBalanceEl.textContent = fmtCurrency(balance);
    };

    const renderList = () => {
      const filtered = applyFilter(entries);
      entryList.innerHTML = "";

      if (filtered.length === 0) {
        emptyState.style.display = "block";
        return;
      }
      emptyState.style.display = "none";

      for (const e of filtered) {
        const row = document.createElement("div");
        row.className = "item";

        // Left meta (desc + tags)
        const meta = document.createElement("div");
        meta.className = "meta";

        const desc = document.createElement("div");
        desc.className = "desc";
        desc.textContent = e.description;

        const tags = document.createElement("div");
        const chipType = document.createElement("span");
        chipType.className = "chip " + (e.type === "income" ? "income-tag" : "expense-tag");
        chipType.textContent = e.type === "income" ? "Income" : "Expense";

        const chipDate = document.createElement("span");
        chipDate.className = "chip";
        chipDate.textContent = e.date;

        tags.appendChild(chipType);
        tags.appendChild(chipDate);

        meta.appendChild(desc);
        meta.appendChild(tags);

        // Amount
        const amount = document.createElement("div");
        amount.className = "amount " + (e.type === "income" ? "income-tag" : "expense-tag");
        amount.textContent = fmtCurrency(e.amount);

        // Actions
        const actions = document.createElement("div");
        actions.className = "item-actions";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "btn";
        editBtn.textContent = "Edit";
        editBtn.addEventListener("click", () => {
          // Load into form for editing
          entryIdInput.value = e.id;
          typeInput.value = e.type;
          amountInput.value = e.amount;
          dateInput.value = e.date;
          descriptionInput.value = e.description;
          descriptionInput.focus();
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger";
        delBtn.textContent = "Delete";
        delBtn.addEventListener("click", () => {
          if (confirm("Delete this entry?")) deleteEntry(e.id);
        });

        actions.appendChild(editBtn);
        actions.appendChild(delBtn);

        row.appendChild(meta);
        row.appendChild(amount);
        row.appendChild(actions);

        entryList.appendChild(row);
      }
    };

    const render = () => {
      renderTotals();
      renderList();
    };

    // ========= Events =========
    // Filter radios
    document.querySelectorAll('input[name="filter"]').forEach((el) => {
      el.addEventListener("change", (e) => {
        currentFilter = e.target.value;
        render();
      });
    });

    // Form submit: create or update
    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const payload = {
        type: typeInput.value,
        amount: amountInput.value,
        date: dateInput.value,
        description: descriptionInput.value,
      };

      // Basic validation
      if (!payload.description.trim()) {
        alert("Description is required.");
        return;
      }
      if (payload.amount === "" || Number(payload.amount) < 0) {
        alert("Amount must be a non-negative number.");
        return;
      }

      const existingId = entryIdInput.value;
      if (existingId) {
        updateEntry(existingId, {
          type: payload.type,
          amount: Number(payload.amount),
          date: payload.date || todayISO(),
          description: payload.description.trim(),
        });
      } else {
        createEntry(payload);
      }

      clearForm();
    });

    // Reset fields
    resetBtn.addEventListener("click", () => clearForm());

    // Clear all
    clearAllBtn.addEventListener("click", () => clearAll());

    // ========= Init =========
    loadFromLS();
    render();
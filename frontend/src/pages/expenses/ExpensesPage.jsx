import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";

const defaults = {
  title: "",
  category: "",
  amount: "",
  expenseDate: "",
  paymentMode: "cash",
  notes: ""
};

const ExpensesPage = () => {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState({
    month: String(new Date().getMonth() + 1),
    year: String(new Date().getFullYear())
  });
  const [form, setForm] = useState(defaults);

  const load = async () => {
    const { data } = await api.get("/expenses", { params: filter });
    setRows(data);
  };

  useEffect(() => {
    load();
  }, []);

  const saveExpense = async (event) => {
    event.preventDefault();
    await api.post("/expenses", {
      ...form,
      amount: Number(form.amount || 0)
    });
    setForm(defaults);
    load();
  };

  const deleteExpense = async (id) => {
    await api.delete(`/expenses/${id}`);
    load();
  };

  const total = rows.reduce((sum, row) => sum + row.amount, 0);

  return (
    <section className="page">
      <SectionHeader
        title="Expense Tracking"
        subtitle="Track operational expenses and include them in monthly profit analytics."
      />

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Add Expense</h3>
          <form className="form-grid" onSubmit={saveExpense}>
            <label>
              Title
              <input required value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} />
            </label>
            <label>
              Category
              <input required value={form.category} onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))} />
            </label>
            <label>
              Amount
              <input
                required
                type="number"
                value={form.amount}
                onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
              />
            </label>
            <label>
              Date
              <input type="date" value={form.expenseDate} onChange={(e) => setForm((prev) => ({ ...prev, expenseDate: e.target.value }))} />
            </label>
            <label>
              Payment Mode
              <select value={form.paymentMode} onChange={(e) => setForm((prev) => ({ ...prev, paymentMode: e.target.value }))}>
                {["cash", "upi", "card", "bank", "other"].map((mode) => (
                  <option key={mode} value={mode}>
                    {mode}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Notes
              <textarea value={form.notes} onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))} />
            </label>
            <button className="btn btn-primary" type="submit">
              Save Expense
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Monthly Expense List</h3>
          <div className="inline-actions">
            <input
              type="number"
              min="1"
              max="12"
              placeholder="Month"
              value={filter.month}
              onChange={(e) => setFilter((prev) => ({ ...prev, month: e.target.value }))}
            />
            <input
              type="number"
              placeholder="Year"
              value={filter.year}
              onChange={(e) => setFilter((prev) => ({ ...prev, year: e.target.value }))}
            />
            <button className="btn" type="button" onClick={load}>
              Apply
            </button>
          </div>
          <p className="muted">Total: INR {total.toLocaleString()}</p>
          <div className="list">
            {rows.map((expense) => (
              <div key={expense._id} className="list-row">
                <div>
                  <strong>{expense.title}</strong>
                  <small>
                    {expense.category} | {new Date(expense.expenseDate).toLocaleDateString()} | {expense.paymentMode}
                  </small>
                </div>
                <div className="row-actions">
                  <small>INR {expense.amount}</small>
                  <button className="btn btn-danger" type="button" onClick={() => deleteExpense(expense._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
            {!rows.length ? <p className="muted">No expense records for selected month.</p> : null}
          </div>
        </article>
      </div>
    </section>
  );
};

export default ExpensesPage;

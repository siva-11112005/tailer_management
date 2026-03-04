import { useEffect, useState } from "react";
import { Bar, BarChart, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";

const ReportsPage = () => {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [daily, setDaily] = useState({ total: 0, rows: [] });
  const [monthly, setMonthly] = useState({ rows: [] });
  const [pendingOrders, setPendingOrders] = useState([]);
  const [deliveredOrders, setDeliveredOrders] = useState([]);
  const [feesPending, setFeesPending] = useState([]);
  const [lowStock, setLowStock] = useState([]);

  const load = async () => {
    const [dailyRes, monthlyRes, pendingRes, deliveredRes, feesRes, stockRes] = await Promise.all([
      api.get("/reports/daily-revenue"),
      api.get("/reports/monthly-revenue", { params: { year } }),
      api.get("/reports/pending-orders"),
      api.get("/reports/delivered-orders"),
      api.get("/reports/student-fees-pending"),
      api.get("/reports/low-stock")
    ]);

    setDaily(dailyRes.data);
    setMonthly(monthlyRes.data);
    setPendingOrders(pendingRes.data);
    setDeliveredOrders(deliveredRes.data);
    setFeesPending(feesRes.data);
    setLowStock(stockRes.data);
  };

  useEffect(() => {
    load();
  }, [year]);

  const chartData = monthly.rows || [];
  const totalRevenue = chartData.reduce((sum, row) => sum + (row.revenue || 0), 0);
  const totalExpense = chartData.reduce((sum, row) => sum + (row.expense || 0), 0);
  const totalProfit = totalRevenue - totalExpense;

  const downloadCsv = async (url, filename, params = {}) => {
    const response = await api.get(url, {
      params,
      responseType: "blob"
    });
    const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const objectUrl = window.URL.createObjectURL(blob);
    link.href = objectUrl;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(objectUrl);
  };

  return (
    <section className="page">
      <SectionHeader
        title="Reports & Analytics"
        subtitle="Daily/monthly revenue, pending and delivered orders, fees due, and low stock visibility."
      />

      <div className="card-grid stats">
        <article className="stat-card">
          <p className="stat-title">Daily Revenue</p>
          <h3 className="stat-value">INR {daily.total}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Pending Orders</p>
          <h3 className="stat-value">{pendingOrders.length}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Delivered Orders</p>
          <h3 className="stat-value">{deliveredOrders.length}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Fees Pending Students</p>
          <h3 className="stat-value">{feesPending.length}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Year Revenue</p>
          <h3 className="stat-value">INR {totalRevenue.toLocaleString()}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Year Expense</p>
          <h3 className="stat-value">INR {totalExpense.toLocaleString()}</h3>
        </article>
        <article className="stat-card">
          <p className="stat-title">Year Profit</p>
          <h3 className="stat-value">INR {totalProfit.toLocaleString()}</h3>
        </article>
      </div>

      <article className="panel">
        <h3>Monthly Revenue vs Expense</h3>
        <div className="inline-actions">
          <input
            type="number"
            value={year}
            onChange={(event) => setYear(event.target.value)}
            placeholder="Year"
          />
          <button
            className="btn"
            type="button"
            onClick={() =>
              downloadCsv("/reports/export/monthly-summary", `monthly-summary-${year}.csv`, {
                year
              })
            }
          >
            Export Monthly CSV
          </button>
        </div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="revenue" fill="#3f4dff" radius={[10, 10, 0, 0]} />
              <Bar dataKey="expense" fill="#ff6f61" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Student Fees Pending Report</h3>
          <div className="inline-actions">
            <button
              className="btn"
              type="button"
              onClick={() =>
                downloadCsv(
                  "/reports/export/student-fees-pending",
                  `student-fees-pending-${Date.now()}.csv`
                )
              }
            >
              Export Fees CSV
            </button>
          </div>
          <div className="list">
            {feesPending.map((student) => (
              <div className="list-row" key={student._id}>
                <strong>{student.name}</strong>
                <small>Pending: INR {student.pending}</small>
              </div>
            ))}
          </div>
        </article>

        <article className="panel">
          <h3>Inventory Low Stock Report</h3>
          <div className="inline-actions">
            <button
              className="btn"
              type="button"
              onClick={() => downloadCsv("/reports/export/low-stock", `low-stock-${Date.now()}.csv`)}
            >
              Export Low Stock CSV
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => downloadCsv("/reports/export/pending-orders", `pending-orders-${Date.now()}.csv`)}
            >
              Export Pending Orders CSV
            </button>
          </div>
          <div className="list">
            {lowStock.map((item) => (
              <div className="list-row" key={item._id}>
                <strong>{item.itemName}</strong>
                <small>
                  Qty {item.quantity} / Threshold {item.lowStockThreshold}
                </small>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
};

export default ReportsPage;

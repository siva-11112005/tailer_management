import { useEffect, useMemo, useState } from "react";
import {
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";
import StatCard from "../../components/StatCard.jsx";

const DashboardPage = () => {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get("/dashboard/summary");
        setSummary(data);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const revenueChartData = useMemo(
    () =>
      (summary?.revenueByMonth || []).map((entry) => ({
        month: `${entry._id.month}/${String(entry._id.year).slice(2)}`,
        revenue: entry.revenue
      })),
    [summary]
  );

  const orderStatusData = useMemo(
    () =>
      (summary?.orderStatus || []).map((entry) => ({
        name: entry._id,
        value: entry.total
      })),
    [summary]
  );

  if (loading) return <div className="panel">Loading dashboard...</div>;

  return (
    <section className="page">
      <SectionHeader
        title="Tailor Command Center"
        subtitle="Live operations snapshot, revenue trend and delivery workflow."
      />

      <div className="card-grid stats">
        <StatCard title="Total Orders" value={summary.cards.totalOrders} />
        <StatCard title="Pending Orders" value={summary.cards.pendingOrders} />
        <StatCard title="Ready for Delivery" value={summary.cards.readyOrders} />
        <StatCard title="Monthly Revenue" value={`INR ${summary.cards.monthlyRevenue.toLocaleString()}`} />
        <StatCard title="Monthly Expense" value={`INR ${summary.cards.monthlyExpense.toLocaleString()}`} />
        <StatCard title="Monthly Profit" value={`INR ${summary.cards.monthlyProfit.toLocaleString()}`} />
        <StatCard title="Total Students" value={summary.cards.totalStudents} />
        <StatCard title="Low Stock Alerts" value={summary.cards.lowStockCount} />
      </div>

      <div className="chart-grid">
        <article className="panel">
          <h3>Revenue Analytics</h3>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={revenueChartData}>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#3f4dff" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="panel">
          <h3>Order Status Chart</h3>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={orderStatusData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label>
                  {orderStatusData.map((entry, index) => (
                    <Cell key={entry.name} fill={["#3f4dff", "#ff6f61", "#0f8f7f", "#f5b700", "#4a261f"][index % 5]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </article>
      </div>

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Recent Activities</h3>
          <div className="list">
            {summary.recentActivities?.map((activity) => (
              <div className="list-row" key={activity._id}>
                <strong>{activity.title}</strong>
                <small>{new Date(activity.createdAt).toLocaleString()}</small>
              </div>
            ))}
            {!summary.recentActivities?.length ? <p className="muted">No activity yet.</p> : null}
          </div>
        </article>

        <article className="panel">
          <h3>Low Stock Alert</h3>
          <div className="list">
            {summary.lowStockItems?.map((item) => (
              <div className="list-row" key={item._id}>
                <strong>{item.itemName}</strong>
                <small>
                  {item.quantity} left / threshold {item.lowStockThreshold}
                </small>
              </div>
            ))}
            {!summary.lowStockItems?.length ? <p className="muted">No low stock items.</p> : null}
          </div>
        </article>
      </div>
    </section>
  );
};

export default DashboardPage;

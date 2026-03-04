import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";

const initialForm = {
  customer: "",
  dressType: "",
  deliveryDate: "",
  trialDate: "",
  status: "cutting",
  referenceImageUrl: "",
  totalAmount: "",
  advancePayment: "",
  notes: ""
};

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [filters, setFilters] = useState({ status: "", q: "" });
  const [form, setForm] = useState(initialForm);
  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [reminderLoading, setReminderLoading] = useState({});

  const clearMessages = () => {
    setError("");
    setFeedback("");
  };

  const loadOrders = async () => {
    try {
      const { data } = await api.get("/orders", { params: filters });
      setOrders(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load orders.");
    }
  };

  const loadCustomers = async () => {
    try {
      const { data } = await api.get("/customers");
      setCustomers(data);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load customers.");
    }
  };

  useEffect(() => {
    loadCustomers();
    loadOrders();
  }, []);

  const createOrder = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.post("/orders", {
        ...form,
        totalAmount: Number(form.totalAmount || 0),
        advancePayment: Number(form.advancePayment || 0)
      });
      setForm(initialForm);
      setFeedback("Order created successfully.");
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create order.");
    }
  };

  const uploadReferenceImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("image", file);
    setUploading(true);
    clearMessages();
    try {
      const { data } = await api.post("/orders/upload-reference", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setForm((prev) => ({ ...prev, referenceImageUrl: data.fileUrl }));
      setFeedback("Reference image uploaded.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to upload image.");
    } finally {
      setUploading(false);
    }
  };

  const updateStatus = async (id, status) => {
    clearMessages();
    try {
      await api.put(`/orders/${id}`, { status });
      setFeedback("Order status updated.");
      loadOrders();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update order status.");
    }
  };

  const sendReminder = async (id) => {
    clearMessages();
    setReminderLoading((prev) => ({ ...prev, [id]: true }));
    try {
      const { data } = await api.post(`/orders/${id}/reminder`);
      const smsStatus = data.sms?.sent
        ? "SMS sent successfully."
        : data.sms?.message || "SMS could not be delivered.";
      setFeedback(`${data.message}. ${smsStatus}`);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send reminder.");
    } finally {
      setReminderLoading((prev) => ({ ...prev, [id]: false }));
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Order Management"
        subtitle="Create orders, assign status flow, track advance and balance, and send reminders."
      />
      {error ? <article className="panel error-text">{error}</article> : null}
      {feedback ? <article className="panel info-text">{feedback}</article> : null}

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Create New Order</h3>
          <form className="form-grid" onSubmit={createOrder}>
            <label>
              Customer
              <select
                required
                value={form.customer}
                onChange={(event) => setForm((prev) => ({ ...prev, customer: event.target.value }))}
              >
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name} - {customer.phone}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dress Type
              <input
                required
                value={form.dressType}
                onChange={(event) => setForm((prev) => ({ ...prev, dressType: event.target.value }))}
              />
            </label>
            <label>
              Delivery Date
              <input
                required
                type="date"
                value={form.deliveryDate}
                onChange={(event) => setForm((prev) => ({ ...prev, deliveryDate: event.target.value }))}
              />
            </label>
            <label>
              Trial Date
              <input
                type="date"
                value={form.trialDate}
                onChange={(event) => setForm((prev) => ({ ...prev, trialDate: event.target.value }))}
              />
            </label>
            <label>
              Status
              <select value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}>
                {["cutting", "stitching", "trial", "ready", "delivered"].map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Reference Image URL
              <input
                type="url"
                placeholder="https://..."
                value={form.referenceImageUrl}
                onChange={(event) => setForm((prev) => ({ ...prev, referenceImageUrl: event.target.value }))}
              />
            </label>
            <label>
              Upload Reference Image
              <input type="file" accept="image/*" onChange={uploadReferenceImage} />
              {uploading ? <small className="muted">Uploading...</small> : null}
              {!uploading && form.referenceImageUrl ? <small className="muted">Uploaded successfully.</small> : null}
            </label>
            <label>
              Total Amount
              <input
                required
                type="number"
                value={form.totalAmount}
                onChange={(event) => setForm((prev) => ({ ...prev, totalAmount: event.target.value }))}
              />
            </label>
            <label>
              Advance Payment
              <input
                type="number"
                value={form.advancePayment}
                onChange={(event) => setForm((prev) => ({ ...prev, advancePayment: event.target.value }))}
              />
            </label>
            <label>
              Notes
              <textarea value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
            </label>
            <button className="btn btn-primary" type="submit">
              Create Order
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Orders Table</h3>
          <div className="inline-actions">
            <input
              placeholder="Search customer/order"
              value={filters.q}
              onChange={(event) => setFilters((prev) => ({ ...prev, q: event.target.value }))}
            />
            <select value={filters.status} onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}>
              <option value="">All Status</option>
              {["cutting", "stitching", "trial", "ready", "delivered"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <button className="btn" type="button" onClick={loadOrders}>
              Apply
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Reference</th>
                  <th>Delivery</th>
                  <th>Status</th>
                  <th>Balance</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>{order.orderId}</td>
                    <td>{order.customer?.name}</td>
                    <td>{order.dressType}</td>
                    <td>
                      {order.referenceImageUrl ? (
                        <a href={order.referenceImageUrl} target="_blank" rel="noreferrer">
                          View
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>{new Date(order.deliveryDate).toLocaleDateString()}</td>
                    <td>
                      <select value={order.status} onChange={(event) => updateStatus(order._id, event.target.value)}>
                        {["cutting", "stitching", "trial", "ready", "delivered"].map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>INR {order.balanceAmount}</td>
                    <td>
                      <button
                        className="btn"
                        type="button"
                        onClick={() => sendReminder(order._id)}
                        disabled={Boolean(reminderLoading[order._id])}
                      >
                        {reminderLoading[order._id] ? "Sending..." : "Reminder"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  );
};

export default OrdersPage;

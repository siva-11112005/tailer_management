import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";

const emptyMeasurement = {
  label: "",
  chest: "",
  waist: "",
  shoulder: "",
  sleeveLength: "",
  pantLength: "",
  hip: "",
  neck: "",
  notes: ""
};

const CustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [searchPhone, setSearchPhone] = useState("");
  const [customerForm, setCustomerForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    notes: ""
  });
  const [editingId, setEditingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [measurement, setMeasurement] = useState(emptyMeasurement);
  const [busy, setBusy] = useState(false);

  const loadCustomers = async (phone) => {
    const { data } = await api.get("/customers", { params: phone ? { phone } : {} });
    setCustomers(data);
  };

  const loadCustomerDetails = async (id) => {
    const { data } = await api.get(`/customers/${id}`);
    setSelected(data);
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const saveCustomer = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (editingId) {
        await api.put(`/customers/${editingId}`, customerForm);
      } else {
        await api.post("/customers", customerForm);
      }
      setCustomerForm({ name: "", phone: "", email: "", address: "", notes: "" });
      setEditingId(null);
      await loadCustomers(searchPhone);
    } finally {
      setBusy(false);
    }
  };

  const removeCustomer = async (id) => {
    await api.delete(`/customers/${id}`);
    if (selected?.customer?._id === id) setSelected(null);
    loadCustomers(searchPhone);
  };

  const saveMeasurement = async (event) => {
    event.preventDefault();
    if (!selected?.customer?._id) return;
    await api.post(`/measurements/customer/${selected.customer._id}`, measurement);
    setMeasurement(emptyMeasurement);
    loadCustomerDetails(selected.customer._id);
  };

  const autofillPrevious = async () => {
    if (!selected?.customer?._id) return;
    const { data } = await api.get(`/measurements/customer/${selected.customer._id}/latest`);
    if (data) {
      setMeasurement({
        label: "",
        chest: data.chest ?? "",
        waist: data.waist ?? "",
        shoulder: data.shoulder ?? "",
        sleeveLength: data.sleeveLength ?? "",
        pantLength: data.pantLength ?? "",
        hip: data.hip ?? "",
        neck: data.neck ?? "",
        notes: data.notes ?? ""
      });
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Customer Management"
        subtitle="Search by phone, track order history, and maintain multiple measurement records."
      />

      <div className="card-grid two-col">
        <article className="panel">
          <h3>{editingId ? "Update Customer" : "Add New Customer"}</h3>
          <form className="form-grid" onSubmit={saveCustomer}>
            <label>
              Name
              <input
                required
                value={customerForm.name}
                onChange={(event) => setCustomerForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </label>
            <label>
              Phone
              <input
                required
                value={customerForm.phone}
                onChange={(event) => setCustomerForm((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={customerForm.email}
                onChange={(event) => setCustomerForm((prev) => ({ ...prev, email: event.target.value }))}
              />
            </label>
            <label>
              Address
              <input
                value={customerForm.address}
                onChange={(event) => setCustomerForm((prev) => ({ ...prev, address: event.target.value }))}
              />
            </label>
            <label>
              Notes
              <textarea
                value={customerForm.notes}
                onChange={(event) => setCustomerForm((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </label>

            <button disabled={busy} className="btn btn-primary" type="submit">
              {busy ? "Saving..." : editingId ? "Update Customer" : "Create Customer"}
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Customer List</h3>
          <div className="inline-actions">
            <input
              placeholder="Search by phone"
              value={searchPhone}
              onChange={(event) => setSearchPhone(event.target.value)}
            />
            <button className="btn" type="button" onClick={() => loadCustomers(searchPhone)}>
              Search
            </button>
          </div>
          <div className="list">
            {customers.map((customer) => (
              <div className="list-row" key={customer._id}>
                <div>
                  <strong>{customer.name}</strong>
                  <small>{customer.phone}</small>
                </div>
                <div className="row-actions">
                  <button className="btn" onClick={() => loadCustomerDetails(customer._id)} type="button">
                    View
                  </button>
                  <button
                    className="btn"
                    onClick={() => {
                      setEditingId(customer._id);
                      setCustomerForm({
                        name: customer.name,
                        phone: customer.phone,
                        email: customer.email || "",
                        address: customer.address || "",
                        notes: customer.notes || ""
                      });
                    }}
                    type="button"
                  >
                    Edit
                  </button>
                  <button className="btn btn-danger" onClick={() => removeCustomer(customer._id)} type="button">
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      {selected?.customer ? (
        <div className="card-grid two-col">
          <article className="panel">
            <div className="section-header">
              <h3>Measurements - {selected.customer.name}</h3>
              <button className="btn" type="button" onClick={autofillPrevious}>
                Auto-fill Previous
              </button>
            </div>
            <form className="form-grid compact" onSubmit={saveMeasurement}>
              <label>
                Label
                <input
                  value={measurement.label}
                  onChange={(event) => setMeasurement((prev) => ({ ...prev, label: event.target.value }))}
                />
              </label>
              {["chest", "waist", "shoulder", "sleeveLength", "pantLength", "hip", "neck"].map((field) => (
                <label key={field}>
                  {field}
                  <input
                    type="number"
                    value={measurement[field]}
                    onChange={(event) => setMeasurement((prev) => ({ ...prev, [field]: event.target.value }))}
                  />
                </label>
              ))}
              <label>
                Notes
                <textarea
                  value={measurement.notes}
                  onChange={(event) => setMeasurement((prev) => ({ ...prev, notes: event.target.value }))}
                />
              </label>
              <button className="btn btn-primary" type="submit">
                Save Measurement
              </button>
            </form>
            <div className="list">
              {(selected.measurements || []).map((item) => (
                <div className="list-row" key={item._id}>
                  <strong>{item.label || "Measurement"}</strong>
                  <small>
                    Chest {item.chest ?? "-"} | Waist {item.waist ?? "-"} | Shoulder {item.shoulder ?? "-"}
                  </small>
                </div>
              ))}
            </div>
          </article>

          <article className="panel">
            <h3>Order History</h3>
            <div className="list">
              {(selected.orders || []).map((order) => (
                <div className="list-row" key={order._id}>
                  <strong>{order.orderId}</strong>
                  <small>
                    {order.dressType} | {order.status} | Delivery {new Date(order.deliveryDate).toLocaleDateString()}
                  </small>
                </div>
              ))}
              {!selected.orders?.length ? <p className="muted">No orders yet.</p> : null}
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
};

export default CustomersPage;

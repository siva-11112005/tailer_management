import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";

const itemDefaults = {
  itemName: "",
  category: "cloth",
  quantity: "",
  unit: "pcs",
  lowStockThreshold: "",
  supplier: ""
};

const supplierDefaults = {
  name: "",
  phone: "",
  email: "",
  address: ""
};

const InventoryPage = () => {
  const [items, setItems] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [itemForm, setItemForm] = useState(itemDefaults);
  const [supplierForm, setSupplierForm] = useState(supplierDefaults);
  const [usageDrafts, setUsageDrafts] = useState({});
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const clearMessages = () => {
    setFeedback("");
    setError("");
  };

  const load = async () => {
    try {
      const [{ data: itemRows }, { data: lowRows }, { data: supplierRows }] = await Promise.all([
        api.get("/inventory"),
        api.get("/inventory/low-stock"),
        api.get("/suppliers")
      ]);
      setItems(itemRows);
      setLowStock(lowRows);
      setSuppliers(supplierRows);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load inventory data.");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveSupplier = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.post("/suppliers", supplierForm);
      setSupplierForm(supplierDefaults);
      setFeedback("Supplier saved.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save supplier.");
    }
  };

  const saveItem = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.post("/inventory", {
        ...itemForm,
        quantity: Number(itemForm.quantity || 0),
        lowStockThreshold: Number(itemForm.lowStockThreshold || 0)
      });
      setItemForm(itemDefaults);
      setFeedback("Inventory item saved.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save item.");
    }
  };

  const deleteItem = async (id) => {
    clearMessages();
    try {
      await api.delete(`/inventory/${id}`);
      setFeedback("Inventory item deleted.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete item.");
    }
  };

  const logUsage = async (id) => {
    clearMessages();
    const quantity = Number(usageDrafts[id] || 0);
    if (!quantity || quantity <= 0) {
      setError("Enter a valid usage quantity.");
      return;
    }
    try {
      await api.post(`/inventory/${id}/usage`, { quantity, notes: "Order consumption" });
      setUsageDrafts((prev) => ({ ...prev, [id]: "" }));
      setFeedback("Usage logged.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to log usage.");
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Inventory Management"
        subtitle="Manage stock, supplier details, low stock alerts and usage history."
      />
      {error ? <article className="panel error-text">{error}</article> : null}
      {feedback ? <article className="panel info-text">{feedback}</article> : null}

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Add Supplier</h3>
          <form className="form-grid compact" onSubmit={saveSupplier}>
            <label>
              Name
              <input required value={supplierForm.name} onChange={(e) => setSupplierForm((p) => ({ ...p, name: e.target.value }))} />
            </label>
            <label>
              Phone
              <input value={supplierForm.phone} onChange={(e) => setSupplierForm((p) => ({ ...p, phone: e.target.value }))} />
            </label>
            <label>
              Email
              <input value={supplierForm.email} onChange={(e) => setSupplierForm((p) => ({ ...p, email: e.target.value }))} />
            </label>
            <label>
              Address
              <input value={supplierForm.address} onChange={(e) => setSupplierForm((p) => ({ ...p, address: e.target.value }))} />
            </label>
            <button className="btn btn-primary" type="submit">
              Save Supplier
            </button>
          </form>
        </article>

        <article className="panel">
          <h3>Add Inventory Item</h3>
          <form className="form-grid compact" onSubmit={saveItem}>
            <label>
              Item Name
              <input required value={itemForm.itemName} onChange={(e) => setItemForm((p) => ({ ...p, itemName: e.target.value }))} />
            </label>
            <label>
              Category
              <select value={itemForm.category} onChange={(e) => setItemForm((p) => ({ ...p, category: e.target.value }))}>
                {["cloth", "thread", "buttons", "zips", "accessories", "other"].map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity
              <input type="number" value={itemForm.quantity} onChange={(e) => setItemForm((p) => ({ ...p, quantity: e.target.value }))} />
            </label>
            <label>
              Unit
              <input value={itemForm.unit} onChange={(e) => setItemForm((p) => ({ ...p, unit: e.target.value }))} />
            </label>
            <label>
              Low Stock Threshold
              <input
                type="number"
                value={itemForm.lowStockThreshold}
                onChange={(e) => setItemForm((p) => ({ ...p, lowStockThreshold: e.target.value }))}
              />
            </label>
            <label>
              Supplier
              <select value={itemForm.supplier} onChange={(e) => setItemForm((p) => ({ ...p, supplier: e.target.value }))}>
                <option value="">Select supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier._id} value={supplier._id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn btn-primary" type="submit">
              Save Item
            </button>
          </form>
        </article>
      </div>

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Low Stock Alert</h3>
          <div className="list">
            {lowStock.map((item) => (
              <div key={item._id} className="list-row">
                <strong>{item.itemName}</strong>
                <small>
                  {item.quantity} {item.unit} left (threshold: {item.lowStockThreshold})
                </small>
              </div>
            ))}
            {!lowStock.length ? <p className="muted">No low stock items.</p> : null}
          </div>
        </article>

        <article className="panel">
          <h3>Stock History / Usage</h3>
          <div className="list">
            {items.map((item) => (
              <div key={item._id} className="list-row">
                <div>
                  <strong>
                    {item.itemName} ({item.category})
                  </strong>
                  <small>
                    Stock: {item.quantity} {item.unit} | Supplier: {item.supplier?.name || "-"}
                  </small>
                </div>
                <div className="row-actions">
                  <input
                    type="number"
                    placeholder="Qty"
                    value={usageDrafts[item._id] || ""}
                    onChange={(event) =>
                      setUsageDrafts((prev) => ({
                        ...prev,
                        [item._id]: event.target.value
                      }))
                    }
                    style={{ width: "90px" }}
                  />
                  <button className="btn" type="button" onClick={() => logUsage(item._id)}>
                    Log Usage
                  </button>
                  <button className="btn btn-danger" type="button" onClick={() => deleteItem(item._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
};

export default InventoryPage;

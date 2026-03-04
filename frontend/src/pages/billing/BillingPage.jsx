import { useEffect, useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { ROLES } from "../../data/nav.js";

const BillingPage = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;
  const [outstanding, setOutstanding] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState("");
  const [manualOrderId, setManualOrderId] = useState("");
  const [bill, setBill] = useState(null);
  const [onlineLoading, setOnlineLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    amount: "",
    mode: "cash",
    gstPercent: "",
    notes: ""
  });

  const clearMessages = () => {
    setFeedback("");
    setError("");
  };

  const load = async () => {
    if (!isAdmin) return;
    try {
      const [{ data: outstandingRows }, { data: paymentRows }] = await Promise.all([
        api.get("/payments/outstanding"),
        api.get("/payments")
      ]);
      setOutstanding(outstandingRows);
      setPayments(paymentRows);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load billing data.");
    }
  };

  useEffect(() => {
    load();
  }, [isAdmin]);

  const loadRazorpayScript = () =>
    new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }

      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const submitPayment = async (event) => {
    event.preventDefault();
    clearMessages();
    try {
      await api.post("/payments", {
        order: selectedOrder,
        amount: Number(form.amount || 0),
        mode: form.mode,
        gstPercent: Number(form.gstPercent || 0),
        notes: form.notes
      });
      setForm({ amount: "", mode: "cash", gstPercent: "", notes: "" });
      setFeedback("Payment saved successfully.");
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save payment.");
    }
  };

  const generateBill = async () => {
    const orderId = isAdmin ? selectedOrder : manualOrderId;
    clearMessages();
    if (!orderId) {
      setError("Select or enter an order ID first.");
      return;
    }
    try {
      const { data } = await api.get(`/payments/bill/${orderId}`);
      setBill(data);
      setFeedback("Bill generated.");
    } catch (err) {
      setBill(null);
      setError(err.response?.data?.message || "Unable to generate bill.");
    }
  };

  const downloadPdfBill = async () => {
    const orderId = isAdmin ? selectedOrder : manualOrderId;
    clearMessages();
    if (!orderId) {
      setError("Select or enter an order ID first.");
      return;
    }
    try {
      const response = await api.get(`/payments/bill/${orderId}/pdf`, {
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `bill-${bill?.orderId || "order"}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setFeedback("PDF downloaded.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to download PDF.");
    }
  };

  const payOnline = async () => {
    if (!selectedOrder) {
      setError("Select an order before online payment.");
      return;
    }
    clearMessages();
    setOnlineLoading(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError("Failed to load Razorpay checkout script.");
        return;
      }

      const selected = outstanding.find((item) => item._id === selectedOrder);
      const payableAmount = Number(form.amount || selected?.balanceAmount || 0);
      if (payableAmount <= 0) {
        setError("Please enter a valid payment amount.");
        return;
      }

      const { data: orderData } = await api.post("/payments/razorpay/create-order", {
        order: selectedOrder,
        amount: payableAmount
      });

      const options = {
        key: orderData.key,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "StitchFlow Tailor Studio",
        description: `Order ${orderData.localOrderCode}`,
        order_id: orderData.razorpayOrderId,
        handler: async (response) => {
          try {
            await api.post("/payments/razorpay/verify", {
              order: selectedOrder,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              amount: payableAmount,
              gstPercent: Number(form.gstPercent || 0),
              notes: form.notes
            });
            setFeedback("Online payment verified successfully.");
            setForm({ amount: "", mode: "cash", gstPercent: "", notes: "" });
            await load();
          } catch (err) {
            setError(err.response?.data?.message || "Payment verification failed.");
          }
        },
        theme: {
          color: "#3f4dff"
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      setError(error.response?.data?.message || "Online payment failed.");
    } finally {
      setOnlineLoading(false);
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Billing & Payments"
        subtitle={
          isAdmin
            ? "Track payment history, outstanding balance and printable bill details."
            : "Enter order ID and download bill in PDF format."
        }
      />
      {error ? <article className="panel error-text">{error}</article> : null}
      {feedback ? <article className="panel info-text">{feedback}</article> : null}

      <div className="card-grid two-col">
        <article className="panel">
          <h3>{isAdmin ? "Receive Payment" : "Download Bill PDF"}</h3>
          {isAdmin ? (
            <form className="form-grid" onSubmit={submitPayment}>
              <label>
                Select Order
                <select value={selectedOrder} onChange={(event) => setSelectedOrder(event.target.value)} required>
                  <option value="">Select outstanding order</option>
                  {outstanding.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.orderId} - {item.customer?.name} (INR {item.balanceAmount})
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Amount
                <input
                  required
                  type="number"
                  value={form.amount}
                  onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
                />
              </label>
              <label>
                Payment Mode
                <select value={form.mode} onChange={(event) => setForm((prev) => ({ ...prev, mode: event.target.value }))}>
                  {["cash", "upi", "card", "online"].map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                GST %
                <input
                  type="number"
                  value={form.gstPercent}
                  onChange={(event) => setForm((prev) => ({ ...prev, gstPercent: event.target.value }))}
                />
              </label>
              <label>
                Notes
                <textarea value={form.notes} onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))} />
              </label>
              <div className="inline-actions">
                <button className="btn btn-primary" type="submit">
                  Save Payment
                </button>
                <button className="btn btn-primary" type="button" onClick={payOnline} disabled={onlineLoading}>
                  {onlineLoading ? "Processing..." : "Pay Online (Razorpay)"}
                </button>
                <button className="btn" type="button" onClick={generateBill}>
                  Generate Bill
                </button>
              </div>
            </form>
          ) : (
            <form
              className="form-grid"
              onSubmit={(event) => {
                event.preventDefault();
                generateBill();
              }}
            >
              <label>
                Order ID
                <input
                  required
                  value={manualOrderId}
                  onChange={(event) => setManualOrderId(event.target.value)}
                  placeholder="Enter order id"
                />
              </label>
              <button className="btn btn-primary" type="submit">
                Generate Bill
              </button>
            </form>
          )}

          {bill ? (
            <div className="bill-box">
              <h4>{bill.billNo}</h4>
              <p>Customer: {bill.customer?.name}</p>
              <p>Order: {bill.orderId}</p>
              <p>Total: INR {bill.totalAmount}</p>
              <p>Paid: INR {bill.paidAmount}</p>
              <p>Balance: INR {bill.balanceAmount}</p>
              <div className="inline-actions">
                <button className="btn" type="button" onClick={() => window.print()}>
                  Print Bill
                </button>
                <button className="btn" type="button" onClick={downloadPdfBill}>
                  Download PDF
                </button>
              </div>
            </div>
          ) : null}
        </article>

        {isAdmin ? (
          <article className="panel">
            <h3>Payment History</h3>
            <div className="list">
              {payments.map((payment) => (
                <div className="list-row" key={payment._id}>
                  <div>
                    <strong>
                      {payment.order?.orderId} - INR {payment.amount}
                    </strong>
                    <small>
                      {payment.mode} | {new Date(payment.paidAt).toLocaleString()}
                    </small>
                  </div>
                  <small>{payment.customer?.name}</small>
                </div>
              ))}
            </div>
          </article>
        ) : null}
      </div>
    </section>
  );
};

export default BillingPage;

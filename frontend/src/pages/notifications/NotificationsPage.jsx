import { useState } from "react";
import api from "../../api/client.js";
import SectionHeader from "../../components/SectionHeader.jsx";

const NotificationsPage = () => {
  const [delivery, setDelivery] = useState({
    orderId: "",
    phone: "",
    customerName: "",
    deliveryDate: ""
  });
  const [fees, setFees] = useState({ studentId: "", phone: "", studentName: "", dueAmount: "" });
  const [deliveryInfo, setDeliveryInfo] = useState("");
  const [deliveryError, setDeliveryError] = useState("");
  const [feesInfo, setFeesInfo] = useState("");
  const [feesError, setFeesError] = useState("");
  const [sendingDelivery, setSendingDelivery] = useState(false);
  const [sendingFees, setSendingFees] = useState(false);

  const formatSmsFeedback = (sms) => {
    if (!sms) return "";
    const provider = sms.provider ? ` via ${sms.provider}` : "";
    if (sms.sent || sms.success) return `SMS sent${provider}.`;
    return `SMS not sent${provider}${sms.message ? ` (${sms.message})` : ""}.`;
  };

  const sendDeliveryReminder = async (event) => {
    event.preventDefault();
    setDeliveryInfo("");
    setDeliveryError("");
    setSendingDelivery(true);
    try {
      const { data } = await api.post("/notifications/delivery-reminder", delivery);
      const smsLine = formatSmsFeedback(data.sms);
      setDeliveryInfo(smsLine ? `${data.message} ${smsLine}` : data.message);
    } catch (error) {
      setDeliveryError(error.response?.data?.message || "Failed to send delivery reminder.");
    } finally {
      setSendingDelivery(false);
    }
  };

  const sendFeeReminder = async (event) => {
    event.preventDefault();
    setFeesInfo("");
    setFeesError("");
    setSendingFees(true);
    try {
      const { data } = await api.post("/notifications/fee-reminder", fees);
      const smsLine = formatSmsFeedback(data.sms);
      setFeesInfo(smsLine ? `${data.message} ${smsLine}` : data.message);
    } catch (error) {
      setFeesError(error.response?.data?.message || "Failed to send fee reminder.");
    } finally {
      setSendingFees(false);
    }
  };

  return (
    <section className="page">
      <SectionHeader
        title="Notification Center"
        subtitle="Send delivery and fee reminders using your configured SMS Gateway."
      />

      <div className="card-grid two-col">
        <article className="panel">
          <h3>Delivery Reminder</h3>
          <form className="form-grid" onSubmit={sendDeliveryReminder}>
            <label>
              Order ID
              <input
                required
                value={delivery.orderId}
                onChange={(event) => setDelivery((prev) => ({ ...prev, orderId: event.target.value }))}
              />
            </label>
            <label>
              Customer Name
              <input
                value={delivery.customerName}
                onChange={(event) => setDelivery((prev) => ({ ...prev, customerName: event.target.value }))}
              />
            </label>
            <label>
              Phone (+91...)
              <input
                required
                value={delivery.phone}
                onChange={(event) => setDelivery((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>
            <label>
              Delivery Date
              <input
                type="date"
                value={delivery.deliveryDate}
                onChange={(event) => setDelivery((prev) => ({ ...prev, deliveryDate: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={sendingDelivery}>
              {sendingDelivery ? "Sending..." : "Send SMS Reminder"}
            </button>
          </form>
          {deliveryError ? <p className="error-text">{deliveryError}</p> : null}
          {deliveryInfo ? <p className="info-text">{deliveryInfo}</p> : null}
        </article>

        <article className="panel">
          <h3>Fee Due Reminder</h3>
          <form className="form-grid" onSubmit={sendFeeReminder}>
            <label>
              Student ID
              <input
                required
                value={fees.studentId}
                onChange={(event) => setFees((prev) => ({ ...prev, studentId: event.target.value }))}
              />
            </label>
            <label>
              Student Name
              <input
                value={fees.studentName}
                onChange={(event) => setFees((prev) => ({ ...prev, studentName: event.target.value }))}
              />
            </label>
            <label>
              Phone (+91...)
              <input
                required
                value={fees.phone}
                onChange={(event) => setFees((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </label>
            <label>
              Due Amount
              <input
                type="number"
                value={fees.dueAmount}
                onChange={(event) => setFees((prev) => ({ ...prev, dueAmount: event.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit" disabled={sendingFees}>
              {sendingFees ? "Sending..." : "Send SMS Reminder"}
            </button>
          </form>
          {feesError ? <p className="error-text">{feesError}</p> : null}
          {feesInfo ? <p className="info-text">{feesInfo}</p> : null}
        </article>
      </div>
    </section>
  );
};

export default NotificationsPage;

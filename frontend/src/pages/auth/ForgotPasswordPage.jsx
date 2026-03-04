import { useState } from "react";
import { Link } from "react-router-dom";
import AuthShell from "../../components/AuthShell.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const ForgotPasswordPage = () => {
  const { forgotPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setInfo("");
    setResetToken("");
    setLoading(true);
    try {
      const data = await forgotPassword(email);
      if (data.resetToken) {
        setResetToken(data.resetToken);
        setInfo(`Reset token: ${data.resetToken}`);
      } else {
        setInfo(data.message || "If the account exists, reset instructions were sent.");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to process request.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      footer={
        <>
          <p className="auth-footnote">
            Remember password? <Link to="/login">Login</Link>
          </p>
          {resetToken ? (
            <p className="auth-footnote">
              Continue reset: <Link to={`/reset-password?token=${resetToken}`}>Reset Password</Link>
            </p>
          ) : null}
          <p className="auth-footnote">
            Need new account? <Link to="/register">Create Account</Link>
          </p>
        </>
      }
    >
        <form onSubmit={onSubmit} className="form-grid">
          <label>
            Account Email
            <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>

          {error ? <p className="error-text">{error}</p> : null}
          {info ? <p className="info-text">{info}</p> : null}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Processing..." : "Generate Reset Token"}
          </button>
        </form>
    </AuthShell>
  );
};

export default ForgotPasswordPage;

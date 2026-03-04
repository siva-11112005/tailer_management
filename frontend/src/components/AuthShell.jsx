import { Scissors } from "lucide-react";

const AuthShell = ({ children, footer }) => {
  return (
    <section className="auth-page-wrap">
      <div className="auth-card">
        <div className="brand">
          <Scissors size={20} />
          <div>
            <h2>StitchFlow</h2>
          </div>
        </div>

        {children}

        {footer ? <div className="auth-footer">{footer}</div> : null}
      </div>
    </section>
  );
};

export default AuthShell;

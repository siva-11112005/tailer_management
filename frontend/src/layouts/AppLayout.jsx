import { LogOut, Menu, Scissors } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getAppNav } from "../data/nav.js";

const AppLayout = () => {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navItems = getAppNav(user);

  return (
    <div className="app-shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <Scissors size={20} />
          <div>
            <h1>StitchFlow</h1>
            <p>Tailor OS</p>
          </div>
        </div>

        <nav className="side-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              onClick={() => setOpen(false)}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-wrap">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setOpen((prev) => !prev)} type="button">
            <Menu size={20} />
          </button>
          <div className="topbar-user">
            <div>
              <p>{user?.name}</p>
              <small>{user?.role}</small>
            </div>
            <button className="icon-btn" onClick={logout} type="button">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppLayout;

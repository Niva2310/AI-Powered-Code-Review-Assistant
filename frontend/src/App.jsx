import React, { useState } from "react";
import { BrowserRouter, Routes, Route, NavLink, useLocation } from "react-router-dom";
import Dashboard from "./pages/Dashboard.jsx";
import Repositories from "./pages/Repositories.jsx";
import CodeReview from "./pages/CodeReview.jsx";
import MetricsDashboard from "./pages/MetricsDashboard.jsx";
import Notifications from "./pages/Notifications.jsx";
import "./App.css";

const NAV = [
  { path: "/",             label: "Dashboard",      icon: "⬡" },
  { path: "/repositories", label: "Repositories",   icon: "◫" },
  { path: "/review",       label: "Code Review",    icon: "✦" },
  { path: "/metrics",      label: "Metrics",        icon: "▦" },
  { path: "/notifications",label: "Notifications",  icon: "◎" },
];

function Sidebar({ collapsed, setCollapsed }) {
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-logo">
        <span className="logo-icon">🛡️</span>
        {!collapsed && <span className="logo-text">Code<strong>Guardian</strong></span>}
      </div>

      <nav className="sidebar-nav">
        {NAV.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            title={collapsed ? item.label : undefined}
          >
            <span className="nav-icon">{item.icon}</span>
            {!collapsed && <span className="nav-label">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} title={collapsed ? "Expand" : "Collapse"}>
        {collapsed ? "›" : "‹"}
      </button>

      {!collapsed && (
        <div className="sidebar-footer">
          <div className="version-tag">v1.0.0</div>
          <div className="status-dot-row">
            <span className="status-dot online" title="Services online" />
            <span style={{ fontSize: "0.75rem", color: "var(--text-2)" }}>All systems</span>
          </div>
        </div>
      )}
    </aside>
  );
}

function Topbar() {
  const location = useLocation();
  const current = NAV.find((n) => n.path === location.pathname) || NAV[0];
  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-icon">{current.icon}</span>
        <h1 className="topbar-title">{current.label}</h1>
      </div>
      <div className="topbar-right">
        <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-2)" }}>
          {new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
        </span>
      </div>
    </header>
  );
}

function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      <div className="main-area">
        <Topbar />
        <main className="page-content">
          <Routes>
            <Route path="/"              element={<Dashboard />} />
            <Route path="/repositories"  element={<Repositories />} />
            <Route path="/review"        element={<CodeReview />} />
            <Route path="/metrics"       element={<MetricsDashboard />} />
            <Route path="/notifications" element={<Notifications />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  );
}

import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { logoutFromFirebase } from "../../services/firebaseAuthService";
import { useAuth } from "../../context/useAuth";
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpen,
  Bot,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Gauge,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
  Zap,
  Map,
  BrainCircuit,
  ScanText,
  Database,
} from "lucide-react";
import { notifications } from "../../data/mockData";
const groups = [
  {
    label: "OVERVIEW",
    items: [
      ["Dashboard", LayoutDashboard, "/"],
      ["Risk intelligence", ShieldAlert, "/risks"],
      ["Geospatial map", Map, "/map"],
      ["Compliance center", ClipboardCheck, "/compliance"],
    ],
  },
  {
    label: "INTELLIGENCE",
    items: [
      ["Document hub", FileText, "/documents"],
      ["Knowledge base / RAG", Database, "/knowledge-base"],
      ["AI copilot", Bot, "/ai-studio"],
      ["NLP workbench", ScanText, "/nlp-workbench"],
      ["Fraud monitoring", AlertTriangle, "/fraud"],
    ],
  },

{
  label: "GOVERNANCE",
  items: [
    ["Incident management", ClipboardList, "/incidents"],
    ["Reports & insights", Activity, "/reports"],
    ["Audit Management", BookOpen, "/audit"],
    ["Audit Logs", ClipboardList, "/audit-logs"],
    ["Audit Findings", ClipboardList, "/audit-findings"],
    ["People & access", Users, "/users"],
  ],
},

] as const;
export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false),
    [mobile, setMobile] = useState(false),
    [notice, setNotice] = useState(false),
    [profile, setProfile] = useState(false),
    [search, setSearch] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, backendUser } = useAuth();

const displayName =
  backendUser?.name ||
  user?.displayName ||
  user?.email?.split("@")[0] ||
  "User";

const displayRole =
  backendUser?.role?.charAt(0).toUpperCase() +
  backendUser?.role?.slice(1) || "Employee";

const initials = displayName
  .split(" ")
  .filter(Boolean)
  .slice(0, 2)
  .map((part: string) => part[0].toUpperCase())
  .join("");
const handleLogout = async () => {
  try {
    await logoutFromFirebase();

    localStorage.removeItem("ercp_user");

    setProfile(false);
    navigate("/login", { replace: true });
  } catch (error) {
    console.error("Logout failed:", error);
  }
};
const navItems: { label: string; path: string }[] = groups.flatMap(
  (group) =>
    group.items.map((item) => ({
      label: item[0],
      path: item[2],
    })),
);

const extraTitles: Record<string, string> = {
  "/vendors": "Vendors",
  "/incidents": "Incidents",
  "/policies": "Policies",
  "/tasks": "Tasks",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

const title =
  navItems.find((item) => item.path === location.pathname)?.label ||
  extraTitles[location.pathname] ||
  "Settings";
  return (
    <div className="app-shell">
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobile ? "mobile-open" : ""}`}
      >
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={21} />
          </div>
          {!collapsed && (
            <div>
              <b>ERCIP</b>
              <span>INTELLIGENCE PLATFORM</span>
            </div>
          )}
          <button className="mobile-close" onClick={() => setMobile(false)}>
            <X size={18} />
          </button>
        </div>
        <div className="workspace">
          <div className="workspace-icon">
            <Building2 size={17} />
          </div>
          {!collapsed && (
            <div className="workspace-copy">
              <b>Acme Corporation</b>
              <span>Enterprise workspace</span>
            </div>
          )}
          {!collapsed && <ChevronDown size={15} />}
        </div>
        <nav className="side-nav">
          {groups.map((g) => (
            <div className="nav-group" key={g.label}>
              <div className="nav-label">{collapsed ? "···" : g.label}</div>
              {g.items.map(([label, Icon, path]) => (
                <NavLink
                  end={path === "/"}
                  key={path}
                  to={path}
                  onClick={() => setMobile(false)}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `nav-link ${isActive ? "active" : ""}`
                  }
                >
                  <Icon size={18} />
                  {!collapsed && <span>{label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="upgrade-card">
            {!collapsed && (
              <>
                <Zap size={15} />
                <b>Unlock more insights</b>
                <p>Explore advanced analytics and AI-powered workflows.</p>
                <button onClick={() => setSearch(true)}>
                  Explore features →
                </button>
              </>
            )}
          </div>
          <NavLink to="/settings" className="nav-link">
            <Settings size={18} />
            {!collapsed && <span>Settings</span>}
          </NavLink>
          <button
            className="collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeftClose size={17} />
            {!collapsed && "Collapse sidebar"}
          </button>
        </div>
      </aside>
      {mobile && (
        <div className="mobile-overlay" onClick={() => setMobile(false)} />
      )}
      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button
              className="icon-btn mobile-menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumbs">
              <span>Workspace</span>
              <ChevronRight size={14} />
              <b>{title}</b>
            </div>
          </div>
          <div className="top-actions">
            <button
              className="search-trigger"
              onClick={() => setSearch(!search)}
            >
              <Search size={16} />
              <span>Search anything...</span>
              <kbd>⌘ K</kbd>
            </button>
            <button className="icon-btn" title="Help">
              <CircleHelp size={18} />
            </button>
            <div className="popover-wrap">
              <button className="icon-btn" onClick={() => setNotice(!notice)}>
                <Bell size={18} />
                <i className="notification-dot" />
              </button>
              {notice && (
                <div className="popover">
                  <b>Notifications</b>
                  {notifications.map((n) => (
                    <p key={n.id}>
                      {n.unread ? "●" : "○"} {n.title}
                      <small>{n.detail}</small>
                    </p>
                  ))}
                </div>
              )}
            </div>
            <div className="profile-wrap">
              <button
                className="profile-button"
                onClick={() => setProfile(!profile)}
              >
             <div className="avatar">{initials}</div>

<div className="profile-copy">
  <b>{displayName}</b>
  <span>{displayRole}</span>
</div>
                <ChevronDown size={14} />
              </button>
{profile && (
  <div className="popover">
 <b>{displayName}</b>
<p>{displayRole}</p>

    <NavLink
      to="/settings"
      onClick={() => setProfile(false)}
    >
      Account settings
    </NavLink>

    <button
      type="button"
      onClick={handleLogout}
      className="logout-button"
    >
      <LogOut size={15} />
      Logout
    </button>
  </div>
)}
            </div>
          </div>
        </header>
        {search && (
          <div className="search-overlay">
            <div className="search-box">
              <Search size={18} />
              <input
                autoFocus
                placeholder="Search risks, controls, documents..."
              />
              <button onClick={() => setSearch(false)}>ESC</button>
            </div>
            <span>Search across your workspace</span>
          </div>
        )}
        <div className="page-content">
          <Outlet />
        </div>
        <footer className="footer">
          <span>© 2026 ERCIP Intelligence Platform</span>
          <span>
            <i className="status-dot" /> All systems operational · v2.0.0
          </span>
        </footer>
      </main>
    </div>
  );
}

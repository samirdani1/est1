import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useSettings } from "../contexts/SettingsContext";
import { useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  Users,
  FileText,
  MessageSquareWarning,
  Settings,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  FolderOpen,
} from "lucide-react";

const adminLinks = [
  { path: "/dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { path: "/filieres", label: "Filières", icon: GraduationCap },
  { path: "/modules", label: "Modules", icon: BookOpen },
  { path: "/professors", label: "Professeurs", icon: Users },
  { path: "/schedules", label: "Emplois du temps", icon: CalendarDays },
  { path: "/documents", label: "Documents", icon: FileText },
  { path: "/complaints", label: "Réclamations", icon: MessageSquareWarning },
  { path: "/settings", label: "Paramètres", icon: Settings },
];

const studentLinks = [
  { path: "/schedules", label: "Emplois du temps", icon: CalendarDays },
  { path: "/documents", label: "Documents", icon: FolderOpen },
  { path: "/complaint", label: "Réclamation", icon: MessageSquareWarning },
];

export default function Sidebar() {
  const { isAdmin } = useAuth();
  const { settings } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const links = isAdmin ? adminLinks : studentLinks;

  return (
    <aside
      className={`bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ${
        collapsed ? "w-16" : "w-64"
      }`}
    >
      <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
        {!collapsed && (
          <span className="font-bold text-slate-800 text-sm truncate">Administration</span>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      <nav className="flex-1 py-4 px-2 space-y-1">
        {links.map((link) => {
          const active = location.pathname === link.path;
          const Icon = link.icon;
          return (
            <button
              key={link.path}
              onClick={() => navigate(link.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? "text-white"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
              style={active ? { backgroundColor: settings.primaryColor } : {}}
              title={collapsed ? link.label : undefined}
            >
              <Icon className="h-5 w-5 flex-shrink-0" />
              {!collapsed && <span className="truncate">{link.label}</span>}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

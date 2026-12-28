import { Link, useLocation } from "wouter";
import { 
  Briefcase, 
  Users, 
  LayoutDashboard, 
  UserCircle,
  Gavel,
  ShieldAlert,
  Pickaxe,
  KeyRound,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";

const menu = [
  { name: "Dashboard", icon: LayoutDashboard, path: "/" },
  { name: "Matters", icon: Briefcase, path: "/matters" },
  { name: "Clients", icon: Users, path: "/clients" },
  { name: "Team Directory", icon: UserCircle, path: "/team" },
  { name: "Logins", icon: KeyRound, path: "/logins" },
];

// The sidebar is hidden on phones, so they get this row of links instead.
export function MobileNav() {
  const [location] = useLocation();
  const { signOut } = useAuth();
  return (
    <nav aria-label="Main" className="md:hidden sticky top-0 z-20 flex overflow-x-auto bg-sidebar text-sidebar-foreground px-2">
      {menu.map((item) => (
        <Link
          key={item.path}
          href={item.path}
          className={`px-3 py-3 text-sm font-medium whitespace-nowrap ${
            (item.path === "/" ? location === "/" : location.startsWith(item.path)) ? "text-sidebar-primary" : ""
          }`}
        >
          {item.path === "/team" ? "Team" : item.name}
        </Link>
      ))}
      <button type="button" onClick={signOut} className="px-3 py-3 text-sm font-medium whitespace-nowrap">Sign out</button>
    </nav>
  );
}

export function Sidebar() {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();

  const isCurrent = (path: string) => {
    if (path === "/" && location !== "/") return false;
    if (path !== "/" && location.startsWith(path)) return true;
    return false;
  };

  return (
    <aside className="fixed top-0 left-0 w-64 h-screen bg-sidebar text-sidebar-foreground border-r border-sidebar-border hidden md:flex flex-col z-10">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-sidebar-primary flex items-center justify-center text-sidebar-primary-foreground font-serif font-bold text-lg">
            LE
          </div>
          <span className="font-serif font-semibold text-lg tracking-wide uppercase">Lex Eden</span>
        </Link>
      </div>

      {/* Nav */}
      <div className="flex-1 overflow-y-auto py-6 px-4">
        <div className="space-y-1">
          {menu.map((item) => (
            <Link 
              key={item.path} 
              href={item.path}
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors text-sm font-medium ${
                isCurrent(item.path) 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </Link>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-sidebar-border">
          <h4 className="px-3 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider mb-2">Practice Areas</h4>
          <div className="space-y-1">
            <div className="flex items-center gap-3 px-3 py-2 text-sm text-sidebar-foreground/60 font-medium">
              <Pickaxe className="w-4 h-4" /> Mining & Solid Minerals
            </div>
            <div className="flex items-center gap-3 px-3 py-2 text-sm text-sidebar-foreground/60 font-medium">
              <ShieldAlert className="w-4 h-4" /> Regulatory Compliance
            </div>
            <div className="flex items-center gap-3 px-3 py-2 text-sm text-sidebar-foreground/60 font-medium">
              <Gavel className="w-4 h-4" /> Dispute Resolution
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-sidebar-border space-y-2">
        {/* Principal Partner */}
        <div className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-sidebar-accent/50 cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-sidebar-primary/20 flex items-center justify-center text-sidebar-primary text-xs font-bold flex-shrink-0">
            WO
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">Barr. &#x2018;Wale Oladejo</p>
            <p className="text-xs text-sidebar-foreground/50 truncate">Principal Partner · CertMed, CertArb</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-3">
          <p className="text-xs text-sidebar-foreground/70 truncate">Signed in: {user.name}</p>
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-1 text-xs font-medium whitespace-nowrap hover:text-sidebar-primary"
          >
            <LogOut className="w-3 h-3" /> Sign out
          </button>
        </div>

        {/* Dark mode toggle + firm address */}
        <div className="flex items-center justify-between px-3">
          <p className="text-[10px] text-sidebar-foreground/35 leading-tight">
            44 Allen Avenue<br />Ikeja, Lagos
          </p>
          <button
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="w-8 h-8 rounded-md flex items-center justify-center text-sidebar-foreground/50 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors flex-shrink-0"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}

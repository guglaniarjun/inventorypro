import React from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { 
  LayoutDashboard, 
  Package, 
  Box, 
  Users, 
  Building2, 
  ClipboardCheck, 
  FileText, 
  Activity, 
  Settings, 
  LogOut,
  Menu,
  X,
  Search,
  CheckSquare
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface NavItem {
  title: string;
  href: string;
  icon: React.ElementType;
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);

  if (!user) return <>{children}</>;

  let navItems: NavItem[] = [];

  switch (user.role) {
    case 'platform_super_admin':
      navItems = [
        { title: "Dashboard", href: "/platform/dashboard", icon: LayoutDashboard },
        { title: "Tenants", href: "/platform/tenants", icon: Building2 },
      ];
      break;
    case 'tenant_super_admin':
    case 'admin':
      navItems = [
        { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { title: "Inventory", href: "/inventory/items", icon: Package },
        { title: "Assets", href: "/assets", icon: Box },
        { title: "Departments", href: "/departments", icon: Building2 },
        { title: "Locations", href: "/locations", icon: Building2 }, // Can use different icon
        { title: "Users", href: "/users", icon: Users },
        { title: "Approvals", href: "/approvals", icon: CheckSquare },
        { title: "Audits", href: "/audits", icon: ClipboardCheck },
        { title: "Reports", href: "/reports", icon: FileText },
        { title: "Activity", href: "/activity-logs", icon: Activity },
      ];
      break;
    case 'department_incharge':
    case 'staff':
      navItems = [
        { title: "Dashboard", href: "/my-dashboard", icon: LayoutDashboard },
        { title: "My Inventory", href: "/my-inventory", icon: Package },
        { title: "My Assets", href: "/my-assets", icon: Box },
        { title: "Stock Actions", href: "/my-inventory/stock-actions", icon: Activity },
      ];
      break;
    case 'auditor':
      navItems = [
        { title: "Dashboard", href: "/audit-dashboard", icon: LayoutDashboard },
        { title: "Inventory Audit", href: "/audit-inventory", icon: Package },
        { title: "Asset Audit", href: "/audit-assets", icon: Box },
      ];
      break;
  }

  const NavContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6">
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded flex items-center justify-center text-primary-foreground">
            <Package className="w-5 h-5" />
          </div>
          InventoryPro
        </h2>
        {user.tenantName && (
          <p className="text-sm text-muted-foreground mt-1 truncate">{user.tenantName}</p>
        )}
      </div>

      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.startsWith(item.href) && (item.href !== '/' || location === '/');
          return (
            <Link key={item.href} href={item.href} onClick={() => setIsMobileOpen(false)}>
              <span className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors text-sm font-medium ${
                isActive 
                  ? "bg-primary text-primary-foreground shadow-sm" 
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}>
                <item.icon className="w-4 h-4" />
                {item.title}
              </span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t mt-auto">
        <div className="flex items-center gap-3 px-3 py-2 mb-2">
          <Avatar className="w-8 h-8 rounded-md bg-secondary">
            <AvatarFallback className="rounded-md bg-primary/10 text-primary">
              {user.fullName?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-foreground">{user.fullName}</p>
            <p className="text-xs text-muted-foreground truncate capitalize">{user.role.replace(/_/g, ' ')}</p>
          </div>
        </div>
        <Button variant="ghost" className="w-full justify-start text-muted-foreground hover:text-foreground" onClick={logout}>
          <LogOut className="w-4 h-4 mr-2" />
          Sign out
        </Button>
        <p className="text-[10px] text-muted-foreground/50 text-center mt-2 select-none">
          InventoryPro v{__APP_VERSION__}
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 border-r bg-card/50 backdrop-blur-sm shrink-0">
        <NavContent />
      </aside>

      {/* Mobile Topbar */}
      <header className="md:hidden absolute top-0 left-0 right-0 h-16 border-b bg-card/80 backdrop-blur-md flex items-center justify-between px-4 z-20">
        <div className="flex items-center gap-2">
          <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ml-2">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-72">
              <NavContent />
            </SheetContent>
          </Sheet>
          <span className="font-bold">InventoryPro</span>
        </div>
        <Link href="/search">
          <Button variant="ghost" size="icon">
            <Search className="w-5 h-5" />
          </Button>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden pt-16 md:pt-0">
        <div className="hidden md:flex h-16 border-b items-center justify-between px-6 shrink-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 sticky top-0">
          <div className="flex-1"></div>
          <Link href="/search">
            <Button variant="outline" className="w-64 justify-start text-muted-foreground" size="sm">
              <Search className="w-4 h-4 mr-2" />
              Search everything...
            </Button>
          </Link>
        </div>
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav for quick actions if needed (optional) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t bg-card flex items-center justify-around px-2 pb-safe z-20">
        {navItems.slice(0, 4).map((item) => {
          const isActive = location === item.href || location.startsWith(item.href + '/');
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.title.split(' ')[0]}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
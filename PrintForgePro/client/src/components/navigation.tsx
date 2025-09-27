import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

export default function Navigation() {
  const [location] = useLocation();
  const { user } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const isActive = (path: string) => location === path;

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  return (
    <nav className="bg-card border-b border-border shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Link href="/">
                <h1 className="text-xl font-bold text-primary cursor-pointer" data-testid="logo">
                  3D Print Pro
                </h1>
              </Link>
            </div>
            <div className="hidden md:block ml-8">
              <div className="flex items-baseline space-x-4">
                <Link href="/">
                  <Button
                    variant={isActive("/") ? "default" : "ghost"}
                    size="sm"
                    data-testid="nav-dashboard"
                  >
                    Dashboard
                  </Button>
                </Link>
                <Link href="/services">
                  <Button
                    variant={isActive("/services") ? "default" : "ghost"}
                    size="sm"
                    data-testid="nav-services"
                  >
                    Services
                  </Button>
                </Link>
                <Link href="/orders">
                  <Button
                    variant={isActive("/orders") ? "default" : "ghost"}
                    size="sm"
                    data-testid="nav-orders"
                  >
                    My Orders
                  </Button>
                </Link>
                <Link href="/new-order">
                  <Button
                    variant={isActive("/new-order") ? "default" : "ghost"}
                    size="sm"
                    data-testid="nav-new-order"
                  >
                    New Order
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="icon" data-testid="button-notifications">
              <i className="fas fa-bell"></i>
            </Button>
            <div className="relative">
              <Button
                variant="ghost"
                className="flex items-center space-x-2 p-2"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                data-testid="button-user-menu"
              >
                <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-primary-foreground text-sm font-medium">
                  {user?.firstName?.charAt(0) || user?.email?.charAt(0) || 'U'}
                </div>
                <span className="hidden md:block text-sm font-medium" data-testid="user-name">
                  {user?.firstName || user?.email || 'User'}
                </span>
                <i className="fas fa-chevron-down text-xs"></i>
              </Button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-card rounded-md shadow-lg border border-border z-50" data-testid="user-menu">
                  <div className="py-1">
                    <Button variant="ghost" className="w-full justify-start px-4 py-2" data-testid="menu-profile">
                      Profile
                    </Button>
                    <Button variant="ghost" className="w-full justify-start px-4 py-2" data-testid="menu-settings">
                      Settings
                    </Button>
                    {user?.isAdmin && (
                      <Link href="/admin">
                        <Button variant="ghost" className="w-full justify-start px-4 py-2" data-testid="menu-admin">
                          Admin Panel
                        </Button>
                      </Link>
                    )}
                    <hr className="border-border my-1" />
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start px-4 py-2" 
                      onClick={handleLogout}
                      data-testid="button-logout"
                    >
                      Sign Out
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

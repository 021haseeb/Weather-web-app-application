import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Cloud,
  MapPin,
  Heart,
  Settings,
  Bot,
  AlertTriangle,
  Map,
  Clock,
  Activity,
  GitCompare,
  LayoutDashboard,
  Users,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Button } from './ui/button';

const navItems = [
  { path: '/', label: 'Weather', icon: Cloud },
  { path: '/forecast', label: 'Forecast', icon: Cloud },
  { path: '/community', label: 'Community', icon: Users },
  { path: '/map', label: 'Map', icon: Map },
  { path: '/alerts', label: 'Alerts', icon: AlertTriangle },
  { path: '/ai-insights', label: 'AI Insights', icon: Bot },
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/time-machine', label: 'History', icon: Clock },
  { path: '/health', label: 'Health', icon: Activity },
  { path: '/compare', label: 'Compare', icon: GitCompare },
  { path: '/favorites', label: 'Favorites', icon: Heart },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const Sidebar = ({ isOpen, isCollapsed, onClose, onToggleCollapse }) => {
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed top-0 left-0 z-50 h-full bg-[var(--card)] border-r border-[var(--border)] transition-all duration-300 ease-in-out',
          // Mobile: slide in from left
          'lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          // Desktop: collapsed or expanded
          isCollapsed ? 'lg:w-16' : 'lg:w-64',
          // Mobile always full width when open
          'w-64'
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between h-14 px-4 border-b border-[var(--border)]">
          {!isCollapsed && (
            <Link to="/" className="flex items-center space-x-2 font-semibold text-lg">
              <Cloud className="h-6 w-6 text-[var(--primary)]" />
              <span>WeatherAI</span>
            </Link>
          )}
          {isCollapsed && (
            <Link to="/" className="mx-auto">
              <Cloud className="h-6 w-6 text-[var(--primary)]" />
            </Link>
          )}

          {/* Close button (mobile) */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    onClick={onClose}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
                      isActive
                        ? 'bg-[var(--primary)] text-white'
                        : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)] hover:bg-[var(--secondary)]',
                      isCollapsed && 'lg:justify-center lg:px-2'
                    )}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <item.icon className="h-5 w-5 flex-shrink-0" />
                    {!isCollapsed && (
                      <span className="text-sm font-medium">{item.label}</span>
                    )}
                    {isCollapsed && (
                      <span className="lg:hidden text-sm font-medium">{item.label}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Collapse toggle (desktop only) */}
        <div className="hidden lg:flex items-center justify-center py-4 border-t border-[var(--border)]">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

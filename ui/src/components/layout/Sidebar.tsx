import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  PenTool,
  Eye,
  Send,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useCampaign } from '../../context/CampaignContext';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (val: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (val: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { isConnected, accountNumber } = useCampaign();

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { label: 'Recipients', icon: Users, path: '/recipients' },
    { label: 'Compose', icon: PenTool, path: '/compose' },
    { label: 'Preview', icon: Eye, path: '/preview' },
    { label: 'Campaign', icon: Send, path: '/campaign' },
    { label: 'History', icon: History, path: '/history' },
    { label: 'Settings', icon: Settings, path: '/settings' },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-gray-900/40 backdrop-blur-xs md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 flex flex-col justify-between bg-white border-r border-gray-200 transition-all duration-300 ease-in-out ${
          collapsed ? 'w-20' : 'w-64'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        {/* Top Header & Brand */}
        <div>
          <div className="h-16 px-4 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-3 overflow-hidden">
              <img
                src="/logo.jpg"
                alt="ColdPulse Logo"
                className="w-10 h-10 rounded-xl object-cover shadow-2xs border border-gray-200 shrink-0"
              />

              {!collapsed && (
                <div className="overflow-hidden">
                  <h1 className="text-base font-bold text-gray-900 tracking-tight leading-none">ColdPulse</h1>
                  <span className="text-[10px] font-medium text-emerald-700 block truncate mt-0.5">
                    WhatsApp Campaign Manager
                  </span>
                </div>
              )}
            </div>

            {/* Desktop Collapse Toggle */}
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="hidden md:flex p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200 shadow-2xs'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Footer Gateway Status */}
        <div className="p-3 border-t border-gray-100">
          <div
            className={`p-3 rounded-xl border ${
              isConnected ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' : 'bg-gray-50 border-gray-200 text-gray-700'
            } ${collapsed ? 'text-center p-2' : ''}`}
          >
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full shrink-0 ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
              {!collapsed && (
                <div className="overflow-hidden">
                  <span className="text-xs font-semibold block truncate">
                    {isConnected ? 'Gateway Active' : 'Disconnected'}
                  </span>
                  <span className="text-[10px] text-gray-500 block truncate font-mono">{accountNumber}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

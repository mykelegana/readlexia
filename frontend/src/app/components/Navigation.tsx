import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { APP_NAME } from '../../constants/app';
import {
  Home,
  FileText,
  BookMarked,
  Settings,
  HelpCircle,
  User,
  LogOut,
  Shield,
  Bell,
  Menu as MenuIcon,
} from 'lucide-react';

export function Navigation() {
  const { user, logout } = useAuth();
  const { settings } = useAccessibility();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  if (!user) return null;

  const isActive = (path: string) => location.pathname === path;
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const usesOpenDyslexic = settings.fontFamily === 'OpenDyslexic';
  const closeMenu = () => setIsMenuOpen(false);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && isMenuOpen) {
      closeMenu();
      menuButtonRef.current?.focus();
    }
  };

  const linkClassName = (path: string, isAdmin = false) =>
    `flex min-h-12 w-full shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-2 text-[1rem] transition-colors min-[1100px]:w-auto min-[1100px]:px-1 min-[1280px]:px-1 ${
      usesOpenDyslexic ? 'min-[1280px]:gap-0.5' : 'min-[1280px]:gap-1'
    } ${
      isActive(path)
        ? isAdmin
          ? 'bg-purple-100 font-bold text-purple-700'
          : 'bg-blue-100 font-bold text-blue-700'
        : 'font-normal text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <nav
      className="site-navigation w-full border-b border-gray-200 bg-white px-3 py-3"
      onKeyDown={handleKeyDown}
    >
      <div
        className={`mx-auto flex w-full min-w-0 flex-col gap-2 min-[1100px]:flex-row min-[1100px]:items-center min-[1100px]:gap-0 min-[1280px]:gap-1 ${
          usesOpenDyslexic ? 'max-w-none' : 'max-w-7xl'
        }`}
      >
        <div className="flex items-center justify-between min-[1100px]:contents">
          <Link
            to="/dashboard"
            onClick={closeMenu}
            className={`shrink-0 whitespace-nowrap text-lg font-bold text-blue-600 no-underline min-[1280px]:text-2xl ${
              usesOpenDyslexic ? 'min-[1100px]:mr-4' : 'min-[1100px]:mr-6'
            }`}
          >
            {APP_NAME}
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            aria-controls="site-navigation-menu"
            aria-expanded={isMenuOpen}
            aria-label="Menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full px-3 py-2 font-semibold text-gray-700 hover:bg-gray-100 min-[1100px]:hidden"
          >
            <MenuIcon size={20} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </div>

        <div
          id="site-navigation-menu"
          className={`${isMenuOpen ? 'flex' : 'hidden'} min-w-0 flex-col gap-2 min-[1100px]:flex min-[1100px]:flex-1 min-[1100px]:flex-row min-[1100px]:items-center min-[1100px]:justify-between ${
            usesOpenDyslexic ? 'min-[1100px]:gap-2' : 'min-[1100px]:gap-6'
          }`}
        >
          <div
            className={`flex min-w-0 flex-col gap-1 min-[1100px]:flex-1 min-[1100px]:flex-row min-[1100px]:flex-nowrap min-[1100px]:items-center ${
              usesOpenDyslexic
                ? 'min-[1100px]:justify-between min-[1100px]:gap-1'
                : 'min-[1100px]:justify-evenly min-[1100px]:gap-4'
            }`}
          >
            {user.role === 'admin' && (
              <Link
                to="/admin"
                onClick={closeMenu}
                aria-current={isActive('/admin') ? 'page' : undefined}
                className={linkClassName('/admin', true)}
              >
                <Shield size={16} aria-hidden="true" />
                <span>Admin</span>
              </Link>
            )}

            <Link
              to="/dashboard"
              onClick={closeMenu}
              aria-current={isActive('/dashboard') ? 'page' : undefined}
              className={linkClassName('/dashboard')}
            >
              <Home size={16} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>

            <Link
              to="/documents"
              onClick={closeMenu}
              aria-current={isActive('/documents') ? 'page' : undefined}
              className={linkClassName('/documents')}
            >
              <FileText size={16} aria-hidden="true" />
              <span>Documents</span>
            </Link>

            <Link
              to="/exercises"
              onClick={closeMenu}
              aria-current={isActive('/exercises') ? 'page' : undefined}
              className={linkClassName('/exercises')}
            >
              <BookMarked size={16} aria-hidden="true" />
              <span>Exercises</span>
            </Link>

            <Link
              to="/settings"
              onClick={closeMenu}
              aria-current={isActive('/settings') ? 'page' : undefined}
              className={linkClassName('/settings')}
            >
              <Settings size={16} aria-hidden="true" />
              <span>Settings</span>
            </Link>

            <Link
              to="/help"
              onClick={closeMenu}
              aria-current={isActive('/help') ? 'page' : undefined}
              className={linkClassName('/help')}
            >
              <HelpCircle size={16} aria-hidden="true" />
              <span>Help</span>
            </Link>

            <Link
              to="/notifications"
              onClick={closeMenu}
              aria-current={isActive('/notifications') ? 'page' : undefined}
              className={linkClassName('/notifications')}
            >
              <Bell size={16} aria-hidden="true" />
              <span>Notifications</span>
            </Link>
          </div>

          <div
            className={`flex min-w-0 flex-col gap-1 min-[1100px]:shrink-0 min-[1100px]:flex-row min-[1100px]:items-center ${
              usesOpenDyslexic ? 'min-[1100px]:gap-3' : 'min-[1100px]:gap-6'
            }`}
          >
            <Link
              to="/profile"
              onClick={closeMenu}
              aria-current={isActive('/profile') ? 'page' : undefined}
              title={user.name}
              aria-label={`Profile: ${user.name}`}
              className={`${linkClassName('/profile')} gap-2 min-[1100px]:gap-2 ${
                usesOpenDyslexic ? 'min-[1280px]:gap-1' : 'min-[1280px]:gap-2'
              }`}
            >
              <User size={20} className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="max-w-12 truncate whitespace-nowrap min-[1280px]:max-w-56">
                <span className="min-[1280px]:hidden">{firstName}</span>
                <span className="hidden min-[1280px]:inline">{user.name}</span>
              </span>
            </Link>

            <button
              type="button"
              onClick={() => {
                closeMenu();
                logout();
              }}
              className={`flex min-h-12 w-full shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full px-2 py-2 text-[1rem] text-gray-600 transition-colors hover:bg-gray-100 min-[1100px]:w-auto min-[1100px]:px-1 min-[1280px]:px-1 ${
                usesOpenDyslexic ? 'min-[1280px]:gap-0.5' : 'min-[1280px]:gap-1'
              }`}
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}

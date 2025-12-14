import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  Home,
  Users,
  ChefHat,
  Receipt,
  PlusCircle,
  Menu,
  X,
  Settings,
  LogOut,
  Star,
  Crown,
  Bell,
  Search,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react'

export default function Sidebar({ setActiveTab }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [isHidden, setIsHidden] = useState(false) // New state for hiding sidebar

  const currentPath = location.pathname.replace(/^\//, '') || 'dashboard'

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileMenuOpen(false)
        document.body.style.overflow = 'unset'
      }
      if (window.innerWidth < 1024) {
        setIsCollapsed(false)
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, path: '/' },
    { id: 'captain', label: 'Captain', icon: Users, path: '/captain' },
    { id: 'kitchen', label: 'Kitchen', icon: ChefHat, path: '/kitchen' },
    { id: 'billing', label: 'Billing', icon: Receipt, path: '/billing' },
    { id: 'addmenu', label: 'Add Menu', icon: PlusCircle, path: '/addmenu', featured: true }
  ]

  const secondaryItems = [
    { id: 'settings', label: 'Settings', icon: Settings, action: () => navigate('/settings') },
    { id: 'logout', label: 'Logout', icon: LogOut, action: () => console.log('logout') }
  ]

  const handleNavigation = (item) => {
    if (item.path) navigate(item.path)
    if (item.id) setActiveTab?.(item.id)
    setIsMobileMenuOpen(false)
    document.body.style.overflow = 'unset'
  }

  const toggleMobileMenu = () => {
    const newState = !isMobileMenuOpen
    setIsMobileMenuOpen(newState)
    document.body.style.overflow = newState ? 'hidden' : 'unset'
  }

  const toggleSidebar = () => {
    setIsHidden(!isHidden)
    // If we're hiding, also close mobile menu and reset collapse state
    if (!isHidden) {
      setIsMobileMenuOpen(false)
      setIsCollapsed(false)
    }
  }

  const showFullLabels = (isHovered || !isCollapsed) && !isHidden

  // If sidebar is completely hidden on desktop
  if (isHidden && window.innerWidth >= 1024) {
    return (
      <>
        {/* Mobile Topbar - Always show on mobile */}
        <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-emerald-800 to-emerald-700 shadow-lg border-b border-emerald-600/50 backdrop-blur-md px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg flex items-center justify-center">
                <Crown size={20} className="text-white drop-shadow-sm" />
              </div>
              <div>
                <h1 className="text-white font-bold text-lg tracking-tight">Hevan Place</h1>
                <p className="text-emerald-100 text-xs font-medium">Premium Dining</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button className="w-9 h-9 rounded-lg bg-emerald-700/60 hover:bg-emerald-600 transition-colors flex items-center justify-center text-white">
                <Bell size={18} />
              </button>
              <button
                onClick={toggleMobileMenu}
                className="w-9 h-9 rounded-lg bg-emerald-700/60 hover:bg-emerald-600 transition-colors flex items-center justify-center text-white"
              >
                {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
            </div>
          </div>
        </header>

        {/* Show toggle button when sidebar is hidden */}
        <button
          onClick={toggleSidebar}
          className="hidden lg:flex fixed top-4 left-4 z-40 w-10 h-10 items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-white shadow-lg border border-slate-600 transition-all duration-200 hover:scale-105"
        >
          <PanelLeftOpen size={20} />
        </button>

        {/* Mobile menu logic remains the same */}
        {isMobileMenuOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
            onClick={toggleMobileMenu}
          />
        )}

        {/* Mobile Sidebar */}
        {isMobileMenuOpen && (
          <aside className="lg:hidden fixed top-0 left-0 z-50 h-screen w-64 transform transition-transform duration-300 ease-out bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 shadow-2xl border-r border-slate-700/60 flex flex-col overflow-hidden">
            {/* Mobile sidebar content - same as before */}
            <div className="p-4 border-b border-slate-700/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg flex items-center justify-center relative">
                    <Crown size={22} className="text-white drop-shadow-sm" />
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-slate-900"></div>
                  </div>
                  <div>
                    <h2 className="text-white font-bold text-lg">Hevan Place</h2>
                    <p className="text-slate-300 text-sm">Premium Dining</p>
                  </div>
                </div>
                <button
                  onClick={toggleMobileMenu}
                  className="w-8 h-8 items-center justify-center rounded-lg bg-slate-700/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-all duration-200"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon
                const isActive = currentPath === item.id || (item.id === 'dashboard' && currentPath === '')

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item)}
                    className={`w-full flex items-center gap-3 rounded-xl p-3 transition-all duration-200 ${
                      isActive 
                        ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/25' 
                        : 'text-slate-300 hover:bg-slate-700/50 hover:text-white hover:shadow-md'
                    }`}
                  >
                    <div className={`flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-200 ${
                      isActive 
                        ? 'bg-white/20' 
                        : item.featured 
                          ? 'bg-yellow-500/10 group-hover:bg-yellow-500/20' 
                          : 'bg-slate-700/30 group-hover:bg-slate-600/50'
                    }`}>
                      <Icon size={20} className={isActive ? 'text-white' : item.featured ? 'text-yellow-400' : 'text-slate-400'} />
                    </div>
                    <span className="font-medium text-sm">{item.label}</span>
                    {item.featured && (
                      <div className="ml-auto flex items-center gap-1 bg-yellow-500/20 px-2 py-1 rounded-full">
                        <Star size={12} className="text-yellow-400" />
                        <span className="text-yellow-400 text-xs font-semibold">New</span>
                      </div>
                    )}
                  </button>
                )
              })}
            </nav>
          </aside>
        )}
      </>
    )
  }

  return (
    <>
      {/* Mobile Topbar */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-emerald-800 to-emerald-700 shadow-lg border-b border-emerald-600/50 backdrop-blur-md px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg flex items-center justify-center">
              <Crown size={20} className="text-white drop-shadow-sm" />
            </div>
            <div>
              <h1 className="text-white font-bold text-lg tracking-tight">Hevan Place</h1>
              <p className="text-emerald-100 text-xs font-medium">Premium Dining</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="w-9 h-9 rounded-lg bg-emerald-700/60 hover:bg-emerald-600 transition-colors flex items-center justify-center text-white">
              <Bell size={18} />
            </button>
            <button
              onClick={toggleMobileMenu}
              className="w-9 h-9 rounded-lg bg-emerald-700/60 hover:bg-emerald-600 transition-colors flex items-center justify-center text-white"
            >
              {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {isMobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={toggleMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`fixed top-0 left-0 z-50 h-screen transform transition-all duration-300 ease-out
          ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCollapsed ? 'w-20' : 'w-64'}
          bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900
          shadow-2xl border-r border-slate-700/60
          flex flex-col overflow-hidden`}
      >
        
        {/* Header Section */}
        <div className="p-4 border-b border-slate-700/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg flex items-center justify-center relative">
                <Crown size={22} className="text-white drop-shadow-sm" />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-slate-900"></div>
              </div>
              
              <div className={`transition-all duration-300 ${showFullLabels ? 'opacity-100 w-auto' : 'opacity-0 w-0 overflow-hidden'}`}>
                <h2 className="text-white font-bold text-lg whitespace-nowrap">Hevan Place</h2>
                <p className="text-slate-300 text-sm whitespace-nowrap">Premium Dining</p>
              </div>
            </div>

            {/* Sidebar Controls */}
            <div className="flex items-center gap-1">
              {/* Hide Sidebar Toggle */}
              <button
                onClick={toggleSidebar}
                className="hidden lg:flex w-8 h-8 items-center justify-center rounded-lg bg-slate-700/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-all duration-200"
                title="Hide sidebar"
              >
                <PanelLeftClose size={16} />
              </button>

              {/* Collapse Toggle */}
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="hidden lg:flex w-8 h-8 items-center justify-center rounded-lg bg-slate-700/50 hover:bg-slate-600 text-slate-300 hover:text-white transition-all duration-200"
              >
                {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              </button>
            </div>
          </div>

          {/* Quick Stats */}
          <div className={`mt-4 transition-all duration-300 ${showFullLabels ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600/30">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-green-300 text-sm font-medium">Online</span>
                </div>
                <div className="text-slate-300 text-xs mt-1">Status</div>
              </div>
              <div className="bg-slate-700/30 rounded-lg p-3 border border-slate-600/30">
                <div className="text-white font-bold text-lg">12</div>
                <div className="text-slate-300 text-xs">Orders</div>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className={`px-3 py-3 transition-all duration-300 ${showFullLabels ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full bg-slate-700/50 border border-slate-600/50 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
            />
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = currentPath === item.id || (item.id === 'dashboard' && currentPath === '')

            return (
              <div key={item.id} className="relative group">
                <button
                  onClick={() => handleNavigation(item)}
                  className={`w-full flex items-center gap-3 rounded-xl p-3 transition-all duration-200 group
                    ${isActive 
                      ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/25' 
                      : 'text-slate-300 hover:bg-slate-700/50 hover:text-white hover:shadow-md'
                    }`}
                >
                  <div className={`flex items-center justify-center w-10 h-10 rounded-lg transition-all duration-200
                    ${isActive 
                      ? 'bg-white/20' 
                      : item.featured 
                        ? 'bg-yellow-500/10 group-hover:bg-yellow-500/20' 
                        : 'bg-slate-700/30 group-hover:bg-slate-600/50'
                    }`}>
                    <Icon size={20} className={isActive ? 'text-white' : item.featured ? 'text-yellow-400' : 'text-slate-400'} />
                  </div>

                  <span className={`font-medium text-sm transition-all duration-200 whitespace-nowrap
                    ${showFullLabels ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
                    {item.label}
                  </span>

                  {item.featured && showFullLabels && (
                    <div className="ml-auto flex items-center gap-1 bg-yellow-500/20 px-2 py-1 rounded-full">
                      <Star size={12} className="text-yellow-400" />
                      <span className="text-yellow-400 text-xs font-semibold">New</span>
                    </div>
                  )}
                </button>

                {/* Enhanced Tooltip */}
                {!showFullLabels && (
                  <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3 pointer-events-none z-50">
                    <div className="bg-slate-800 text-white text-sm px-3 py-2 rounded-lg shadow-xl border border-slate-600 whitespace-nowrap">
                      {item.label}
                      {item.featured && (
                        <div className="absolute -top-1 -right-1 w-2 h-2 bg-yellow-400 rounded-full"></div>
                      )}
                    </div>
                    <div className="absolute -left-1 top-1/2 -translate-y-1/2 w-2 h-2 bg-slate-800 transform rotate-45"></div>
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Bottom Section */}
        <div className="p-4 border-t border-slate-700/50 space-y-4">
          {/* Secondary Actions */}
          <div className="space-y-1">
            {secondaryItems.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  onClick={item.action}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-slate-300 hover:bg-slate-700/50 hover:text-white transition-all duration-200 group"
                >
                  <div className="w-10 h-10 rounded-lg bg-slate-700/30 flex items-center justify-center group-hover:bg-slate-600/50 transition-colors">
                    <Icon size={18} />
                  </div>
                  <span className={`font-medium text-sm transition-all duration-200 whitespace-nowrap
                    ${showFullLabels ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
                    {item.label}
                  </span>
                </button>
              )
            })}
          </div>

          {/* User Profile */}
          <div className="bg-slate-700/30 rounded-xl p-3 border border-slate-600/30">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 shadow-md flex items-center justify-center">
                <span className="text-white font-bold text-sm">AD</span>
              </div>
              
              <div className={`transition-all duration-300 flex-1 min-w-0 ${showFullLabels ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
                <div className="text-white font-semibold text-sm truncate">Admin User</div>
                <div className="text-slate-300 text-xs truncate">Manager</div>
              </div>

              {/* Quick Actions */}
              <div className={`flex gap-1 transition-all duration-300 ${showFullLabels ? 'opacity-100' : 'opacity-0 w-0 overflow-hidden'}`}>
                <button className="w-8 h-8 rounded-lg bg-slate-600/50 hover:bg-slate-500 flex items-center justify-center text-slate-300 hover:text-white transition-colors">
                  <Bell size={14} />
                </button>
                <button className="w-8 h-8 rounded-lg bg-slate-600/50 hover:bg-slate-500 flex items-center justify-center text-slate-300 hover:text-white transition-colors">
                  <Settings size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Current Page */}
          <div className="lg:hidden text-center pt-2 border-t border-slate-700/30">
            <div className="text-slate-400 text-sm font-medium">
              {menuItems.find(item => currentPath === item.id)?.label || 'Dashboard'}
            </div>
          </div>
        </div>
      </aside>

      {/* Custom Scrollbar Styles */}
      <style jsx>{`
        nav::-webkit-scrollbar {
          width: 4px;
        }
        nav::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        nav::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.2);
          border-radius: 10px;
        }
        nav::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.3);
        }
      `}</style>
    </>
  )
}
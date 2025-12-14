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
  ChevronDown,
  User,
  Package,
  BarChart3
} from 'lucide-react'

export default function Navbar({ setActiveTab }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false)

  const currentPath = location.pathname.replace(/^\//, '') || 'dashboard'

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsMobileMenuOpen(false)
        document.body.style.overflow = 'unset'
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

  return (
    <>
      {/* Main Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white shadow-lg border-b border-emerald-100">
        <div className="px-4 lg:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Left Section - Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-500 shadow-lg flex items-center justify-center">
                <Crown size={20} className="text-white drop-shadow-sm" />
              </div>
              <div className="hidden lg:block">
                <h1 className="text-emerald-800 font-bold text-lg tracking-tight">Hevan Place</h1>
                <p className="text-emerald-600 text-xs font-medium">Premium Dining</p>
              </div>
            </div>

            {/* Center Section - Navigation (Desktop) */}
            <div className="hidden lg:flex items-center gap-1">
              {menuItems.map((item) => {
                const Icon = item.icon
                const isActive = currentPath === item.id || (item.id === 'dashboard' && currentPath === '')

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-200 relative group
                      ${isActive 
                        ? 'bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 font-semibold' 
                        : 'text-emerald-600 hover:bg-emerald-50 hover:text-emerald-800'
                      }`}
                  >
                    <Icon size={18} className={isActive ? 'text-emerald-600' : 'text-emerald-500'} />
                    <span className="text-sm font-medium">{item.label}</span>
                    
                    {item.featured && (
                      <div className="absolute -top-1 -right-1 flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full text-xs">
                     
                       
                      </div>
                    )}

                    {/* Active indicator */}
                    {isActive && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-emerald-500 rounded-t-full"></div>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Right Section - Actions */}
            <div className="flex items-center gap-3">
            

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="flex items-center gap-2 p-1 rounded-xl hover:bg-emerald-50 transition-colors"
                >
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-green-500 flex items-center justify-center">
                    <User size={16} className="text-white" />
                  </div>
                  <div className="hidden lg:block text-left">
                    <div className="text-sm font-medium text-emerald-800">Admin User</div>
                    <div className="text-xs text-emerald-600">Manager</div>
                  </div>
                  <ChevronDown size={16} className="text-emerald-500 hidden lg:block" />
                </button>

                {/* Profile Dropdown Menu */}
                {isProfileDropdownOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setIsProfileDropdownOpen(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-emerald-100 py-2 z-50">
                      <div className="px-4 py-3 border-b border-emerald-100">
                        <div className="text-sm font-medium text-emerald-800">Admin User</div>
                        <div className="text-xs text-emerald-600">admin@hevanplace.com</div>
                      </div>
                      {secondaryItems.map((item) => {
                        const Icon = item.icon
                        return (
                          <button
                            key={item.id}
                            onClick={item.action}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-emerald-700 hover:bg-emerald-50 transition-colors"
                          >
                            <Icon size={16} className="text-emerald-500" />
                            {item.label}
                          </button>
                        )
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Mobile Menu Toggle */}
              <button
                onClick={toggleMobileMenu}
                className="lg:hidden w-10 h-10 rounded-xl bg-emerald-50 hover:bg-emerald-100 transition-colors flex items-center justify-center text-emerald-600"
              >
                {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
          </div>

          {/* Mobile Search Bar */}
          <div className={`lg:hidden pb-4 transition-all duration-300 ${
            isSearchOpen ? 'opacity-100 max-h-20' : 'opacity-0 max-h-0 overflow-hidden'
          }`}>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-emerald-400" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full bg-emerald-50 border border-emerald-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-emerald-800 placeholder-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-300"
              />
            </div>
          </div>
        </div>

        {/* Mobile Menu Overlay */}
        {isMobileMenuOpen && (
          <div 
            className="lg:hidden fixed inset-0 bg-black/30 backdrop-blur-sm z-40 top-16"
            onClick={toggleMobileMenu}
          />
        )}

        {/* Mobile Menu */}
        <div className={`lg:hidden fixed top-16 left-0 right-0 bg-white shadow-xl border-t border-emerald-100 z-50 transform transition-transform duration-300 ease-out ${
          isMobileMenuOpen ? 'translate-y-0' : '-translate-y-full'
        }`}>
          <div className="px-4 py-3">
            {/* Mobile Navigation */}
            <div className="space-y-1 mb-6">
              {menuItems.map((item) => {
                const Icon = item.icon
                const isActive = currentPath === item.id || (item.id === 'dashboard' && currentPath === '')

                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavigation(item)}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                      isActive 
                        ? 'bg-gradient-to-r from-emerald-50 to-green-50 text-emerald-700 font-semibold' 
                        : 'text-emerald-600 hover:bg-emerald-50'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isActive 
                        ? 'bg-emerald-100' 
                        : item.featured 
                          ? 'bg-yellow-50' 
                          : 'bg-emerald-50'
                    }`}>
                      <Icon size={18} className={isActive ? 'text-emerald-600' : item.featured ? 'text-yellow-500' : 'text-emerald-500'} />
                    </div>
                    <span className="text-sm font-medium">{item.label}</span>
                    {item.featured && (
                      <div className="ml-auto flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs">
                        <Star size={10} />
                        <span className="font-semibold">New</span>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>

            {/* Mobile Quick Stats */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-green-600 text-sm font-medium">Online</span>
                </div>
                <div className="text-emerald-700 text-xs mt-1">Status</div>
              </div>
              <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                <div className="text-emerald-800 font-bold text-lg">12</div>
                <div className="text-emerald-700 text-xs">Orders</div>
              </div>
            </div>

            {/* Mobile Secondary Actions */}
            <div className="border-t border-emerald-100 pt-4">
              <div className="space-y-1">
                {secondaryItems.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      onClick={item.action}
                      className="w-full flex items-center gap-3 p-3 rounded-xl text-emerald-600 hover:bg-emerald-50 transition-colors"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
                        <Icon size={18} />
                      </div>
                      <span className="text-sm font-medium">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Add padding to content to account for fixed navbar */}
      <div className="pt-16 lg:pt-0">
        {/* Your page content will go here */}
      </div>

      {/* Custom Styles */}
      <style jsx>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .profile-dropdown {
          animation: slideDown 0.2s ease-out;
        }
      `}</style>
    </>
  )
}
// src/components/Dashboard.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ref, onValue, off } from 'firebase/database'
import { database } from '../Firebase/config'
import { 
  Users, 
  ChefHat, 
  ShoppingCart, 
  DollarSign, 
  Clock, 
  TrendingUp, 
  Package,
  Bell,
  CheckCircle,
  AlertCircle,
  BarChart3,
  Receipt,
  Utensils,
  Activity,
  TrendingDown,
  Calendar,
  RefreshCw
} from 'lucide-react'

const Dashboard = () => {
  const navigate = useNavigate()
  const [tables, setTables] = useState([])
  const [orders, setOrders] = useState({})
  const [bills, setBills] = useState({})
  const [activeTab, setActiveTab] = useState('overview') // 'overview', 'analytics'
  const [timeFilter, setTimeFilter] = useState('today') // 'today', 'week', 'month'
  const [lastUpdated, setLastUpdated] = useState(new Date())

  // Fetch data from Firebase
  useEffect(() => {
    const tablesRef = ref(database, 'tables')
    const ordersRef = ref(database, 'orders')
    const billsRef = ref(database, 'bills')

    const unsubscribeTables = onValue(tablesRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const tablesArray = Object.entries(data).map(([id, table]) => ({
          id,
          ...table
        }))
        setTables(tablesArray)
      }
    })

    const unsubscribeOrders = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setOrders(data)
      }
    })

    const unsubscribeBills = onValue(billsRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setBills(data)
      }
    })

    return () => {
      off(tablesRef)
      off(ordersRef)
      off(billsRef)
    }
  }, [])

  // Calculate statistics
  const getStats = () => {
    const activeOrders = Object.values(orders).filter(order => order.status === 'active')
    const pendingItems = activeOrders.flatMap(order => 
      order.items?.filter(item => item.status === 'pending') || []
    )
    const preparingItems = activeOrders.flatMap(order => 
      order.items?.filter(item => item.status === 'preparing') || []
    )
    const occupiedTables = tables.filter(table => table.status === 'occupied')
    
    // Today's revenue
    const today = new Date().toDateString()
    const todayBills = Object.values(bills).filter(bill => 
      new Date(bill.completedAt).toDateString() === today
    )
    const todayRevenue = todayBills.reduce((sum, bill) => sum + bill.finalTotal, 0)

    // Weekly revenue
    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    const weeklyBills = Object.values(bills).filter(bill => 
      new Date(bill.completedAt) >= weekAgo
    )
    const weeklyRevenue = weeklyBills.reduce((sum, bill) => sum + bill.finalTotal, 0)

    return {
      totalTables: tables.length,
      occupiedTables: occupiedTables.length,
      activeOrders: activeOrders.length,
      pendingItems: pendingItems.length,
      preparingItems: preparingItems.length,
      todayRevenue,
      todayBills: todayBills.length,
      weeklyRevenue,
      weeklyBills: weeklyBills.length
    }
  }

  const stats = getStats()

  // Get recent activity
  const getRecentActivity = () => {
    const allActivities = []
    
    // Add active orders
    Object.values(orders)
      .filter(order => order.status === 'active')
      .forEach(order => {
        allActivities.push({
          type: 'order',
          table: order.tableNumber,
          time: order.createdAt,
          status: 'active',
          description: `Order #${order.orderNumber} from Table ${order.tableNumber}`,
          items: order.items?.length || 0
        })
      })

    // Add recent bills
    Object.values(bills)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 3)
      .forEach(bill => {
        allActivities.push({
          type: 'bill',
          table: bill.tableNumber,
          time: bill.completedAt,
          status: 'completed',
          description: `Bill paid for Table ${bill.tableNumber}`,
          amount: bill.finalTotal
        })
      })

    return allActivities.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 6)
  }

  const recentActivity = getRecentActivity()

  // Get urgent orders
  const getUrgentOrders = () => {
    const urgentOrders = Object.values(orders)
      .filter(order => order.status === 'active')
      .filter(order => {
        const orderTime = new Date(order.createdAt)
        const now = new Date()
        const diffInMinutes = (now - orderTime) / (1000 * 60)
        return diffInMinutes > 15 // Orders older than 15 minutes
      })

    return urgentOrders.slice(0, 3)
  }

  const urgentOrders = getUrgentOrders()

  const refreshData = () => {
    setLastUpdated(new Date())
    // Force re-render to update stats
  }

  const getOrderStatusColor = (order) => {
    const hasPending = order.items?.some(item => item.status === 'pending')
    const hasPreparing = order.items?.some(item => item.status === 'preparing')
    
    if (hasPending) return 'bg-yellow-500'
    if (hasPreparing) return 'bg-blue-500'
    return 'bg-green-500'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-8 lg:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
     

        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-10 mb-8">
          <div className="flex">
            {[
              { id: 'overview', label: 'Overview', icon: Activity },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 py-3 px-4 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === id
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats Grid - Compact */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Tables */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Tables</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{stats.totalTables}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      <span className="text-green-600 font-medium">{stats.occupiedTables}</span> occupied • 
                      <span className="text-blue-600 font-medium"> {stats.totalTables - stats.occupiedTables}</span> available
                    </p>
                  </div>
                  <div className="bg-emerald-100 p-2 rounded-lg">
                    <Users className="text-emerald-600" size={20} />
                  </div>
                </div>
              </div>

              {/* Active Orders */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Active Orders</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">{stats.activeOrders}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      <span className="text-yellow-600 font-medium">{stats.pendingItems}</span> pending • 
                      <span className="text-blue-600 font-medium"> {stats.preparingItems}</span> cooking
                    </p>
                  </div>
                  <div className="bg-yellow-100 p-2 rounded-lg">
                    <ShoppingCart className="text-yellow-600" size={20} />
                  </div>
                </div>
              </div>

              {/* Today's Revenue */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Today's Revenue</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">₹{stats.todayRevenue}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      <span className="text-green-600 font-medium">{stats.todayBills}</span> bills
                    </p>
                  </div>
                  <div className="bg-green-100 p-2 rounded-lg">
                    <DollarSign className="text-green-600" size={20} />
                  </div>
                </div>
              </div>

              {/* Kitchen Status */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 font-medium">Kitchen Load</p>
                    <p className="text-2xl font-bold text-gray-800 mt-1">
                      {stats.pendingItems === 0 ? 'Normal' : 'High'}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {stats.pendingItems} items waiting
                    </p>
                  </div>
                  <div className="bg-red-100 p-2 rounded-lg">
                    <ChefHat className="text-red-600" size={20} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Quick Actions */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Quick Actions</h3>
                  <div className="space-y-3">
                    <button
                      onClick={() => navigate('/captain')}
                      className="w-full p-3 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition-colors flex items-center gap-3"
                    >
                      <div className="bg-emerald-500 p-2 rounded-lg">
                        <Users className="text-white" size={18} />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-emerald-800">Take Order</p>
                        <p className="text-xs text-emerald-600">Captain View</p>
                      </div>
                    </button>

                    <button
                      onClick={() => navigate('/kitchen')}
                      className="w-full p-3 bg-orange-50 hover:bg-orange-100 rounded-xl border border-orange-200 transition-colors flex items-center gap-3"
                    >
                      <div className="bg-orange-500 p-2 rounded-lg">
                        <ChefHat className="text-white" size={18} />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-orange-800">Kitchen Orders</p>
                        <p className="text-xs text-orange-600">Manage preparation</p>
                      </div>
                    </button>

                    <button
                      onClick={() => navigate('/billing')}
                      className="w-full p-3 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200 transition-colors flex items-center gap-3"
                    >
                      <div className="bg-blue-500 p-2 rounded-lg">
                        <Receipt className="text-white" size={18} />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-blue-800">Billing</p>
                        <p className="text-xs text-blue-600">Generate bills</p>
                      </div>
                    </button>

                    <button
                      onClick={() => navigate('/addmenu')}
                      className="w-full p-3 bg-purple-50 hover:bg-purple-100 rounded-xl border border-purple-200 transition-colors flex items-center gap-3"
                    >
                      <div className="bg-purple-500 p-2 rounded-lg">
                        <Utensils className="text-white" size={18} />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-purple-800">Add Menu</p>
                        <p className="text-xs text-purple-600">Update menu items</p>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4 h-full">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">Recent Activity</h3>
                    <Clock className="text-gray-400" size={18} />
                  </div>
                  <div className="space-y-3">
                    {recentActivity.map((activity, index) => (
                      <div key={index} className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`w-2 h-2 rounded-full ${
                              activity.status === 'active' ? 'bg-yellow-500' : 'bg-green-500'
                            }`} />
                            <div>
                              <p className="font-medium text-gray-800 text-sm">{activity.description}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(activity.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                              </p>
                            </div>
                          </div>
                          {activity.type === 'order' && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-lg">
                              {activity.items} items
                            </span>
                          )}
                          {activity.type === 'bill' && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-lg">
                              ₹{activity.amount}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Urgent Orders Section */}
            {urgentOrders.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-yellow-200 p-4">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="text-yellow-500" size={20} />
                  <h3 className="text-lg font-semibold text-gray-800">Urgent Attention Needed</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {urgentOrders.map((order) => (
                    <div key={order.id} className="bg-yellow-50 rounded-xl p-3 border border-yellow-200">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Package size={16} className="text-yellow-600" />
                          <span className="font-medium text-gray-800">Order #{order.orderNumber}</span>
                        </div>
                        <span className="px-2 py-1 bg-yellow-500 text-white text-xs font-medium rounded-lg">
                          Urgent
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">Table {order.tableNumber}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-500">
                          {order.items?.length || 0} items waiting
                        </span>
                        <button
                          onClick={() => navigate('/kitchen')}
                          className="text-sm text-yellow-600 hover:text-yellow-700 font-medium"
                        >
                          View →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            {/* Time Filter */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Business Analytics</h2>
                <div className="flex items-center gap-2">
                  {['today', 'week', 'month'].map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setTimeFilter(filter)}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize ${
                        timeFilter === filter
                          ? 'bg-emerald-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              {/* Analytics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl border border-green-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-800">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-800 mt-1">
                        ₹{timeFilter === 'today' ? stats.todayRevenue : stats.weeklyRevenue}
                      </p>
                    </div>
                    <div className="bg-green-100 p-2 rounded-lg">
                      <DollarSign className="text-green-600" size={20} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    <TrendingUp className="text-green-500" size={16} />
                    <span className="text-xs text-green-600 font-medium">
                      {timeFilter === 'today' ? 'Today' : 'This week'}
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-50 rounded-xl border border-blue-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-800">Orders Processed</p>
                      <p className="text-2xl font-bold text-gray-800 mt-1">
                        {timeFilter === 'today' ? stats.todayBills : stats.weeklyBills}
                      </p>
                    </div>
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Package className="text-blue-600" size={20} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    <CheckCircle className="text-blue-500" size={16} />
                    <span className="text-xs text-blue-600 font-medium">
                      Successful orders
                    </span>
                  </div>
                </div>

                <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-50 rounded-xl border border-purple-200">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-purple-800">Table Occupancy</p>
                      <p className="text-2xl font-bold text-gray-800 mt-1">
                        {Math.round((stats.occupiedTables / stats.totalTables) * 100)}%
                      </p>
                    </div>
                    <div className="bg-purple-100 p-2 rounded-lg">
                      <Users className="text-purple-600" size={20} />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    <TrendingUp className="text-purple-500" size={16} />
                    <span className="text-xs text-purple-600 font-medium">
                      Current rate
                    </span>
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-white rounded-xl border border-gray-200">
                  <h4 className="font-medium text-gray-800 mb-3">Order Status</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Active Orders</span>
                      <span className="font-medium text-gray-800">{stats.activeOrders}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Items Pending</span>
                      <span className="font-medium text-yellow-600">{stats.pendingItems}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Items Cooking</span>
                      <span className="font-medium text-blue-600">{stats.preparingItems}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-white rounded-xl border border-gray-200">
                  <h4 className="font-medium text-gray-800 mb-3">Quick Insights</h4>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Average Bill Value</span>
                      <span className="font-medium text-green-600">
                        ₹{stats.todayBills > 0 ? Math.round(stats.todayRevenue / stats.todayBills) : 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Order to Bill Time</span>
                      <span className="font-medium text-blue-600">~25 min</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Kitchen Efficiency</span>
                      <span className="font-medium text-purple-600">
                        {stats.pendingItems === 0 ? 'High' : 'Medium'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Coming Soon */}
              <div className="mt-6 p-4 bg-gray-50 rounded-xl border border-gray-200">
                <div className="flex items-center gap-3">
                  <BarChart3 className="text-gray-400" size={20} />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Advanced Analytics</p>
                    <p className="text-xs text-gray-500">Detailed charts and reports coming soon</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Status Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-gray-600">System Active</span>
            </div>
            <div className="text-gray-500">
              Connected to Firebase in real-time
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/settings')}
              className="text-gray-500 hover:text-gray-700"
            >
              Settings
            </button>
            <button
              onClick={() => navigate('/addmenu')}
              className="flex items-center gap-2 px-3 py-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-colors"
            >
              <Utensils size={14} />
              <span>Update Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard
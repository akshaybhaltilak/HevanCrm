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
  AlertCircle,
  ArrowRight,
  Plus,
  Receipt,
  Utensils
} from 'lucide-react'

const Dashboard = () => {
  const navigate = useNavigate()
  const [tables, setTables] = useState([])
  const [orders, setOrders] = useState({})
  const [bills, setBills] = useState({})
  const [selectedFloor, setSelectedFloor] = useState('all')
  const [activeTab, setActiveTab] = useState('overview') // 'overview', 'tables', 'analytics'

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

    return {
      totalTables: tables.length,
      occupiedTables: occupiedTables.length,
      activeOrders: activeOrders.length,
      pendingItems: pendingItems.length,
      preparingItems: preparingItems.length,
      todayRevenue,
      todayBills: todayBills.length
    }
  }

  const stats = getStats()

  // Group tables by floor
  const floors = {}
  tables.forEach(table => {
    if (!floors[table.floor]) {
      floors[table.floor] = []
    }
    floors[table.floor].push(table)
  })

  const filteredTables = selectedFloor === 'all' 
    ? tables 
    : tables.filter(table => table.floor === selectedFloor)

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
          description: `New order from Table ${order.tableNumber}`
        })
      })

    // Add recent bills
    Object.values(bills)
      .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
      .slice(0, 5)
      .forEach(bill => {
        allActivities.push({
          type: 'bill',
          table: bill.tableNumber,
          time: bill.completedAt,
          status: 'completed',
          description: `Bill generated for Table ${bill.tableNumber} - ₹${bill.finalTotal}`
        })
      })

    return allActivities.sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 10)
  }

  const recentActivity = getRecentActivity()

  const getTableStatusColor = (status) => {
    switch (status) {
      case 'occupied': return 'bg-red-500'
      case 'available': return 'bg-green-500'
      default: return 'bg-gray-500'
    }
  }

  const getOrderStatusColor = (order) => {
    const hasPending = order.items?.some(item => item.status === 'pending')
    const hasPreparing = order.items?.some(item => item.status === 'preparing')
    
    if (hasPending) return 'bg-yellow-500'
    if (hasPreparing) return 'bg-blue-500'
    return 'bg-green-500'
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-6 border border-gray-100">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-6 lg:space-y-0">
            <div>
              <h1 className="text-4xl font-bold text-gray-800 mb-2">Restaurant Dashboard</h1>
              <p className="text-gray-600 text-lg">Real-time overview of your restaurant operations</p>
            </div>
            
            <div className="flex space-x-4">
              <button
                onClick={() => navigate('/captain')}
                className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white px-6 py-3 rounded-2xl font-semibold hover:from-emerald-600 hover:to-emerald-700 transition-all flex items-center space-x-2"
              >
                <Users size={20} />
                <span>Captain View</span>
              </button>
              <button
                onClick={() => navigate('/kitchen')}
                className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-3 rounded-2xl font-semibold hover:from-orange-600 hover:to-red-600 transition-all flex items-center space-x-2"
              >
                <ChefHat size={20} />
                <span>Kitchen View</span>
              </button>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-3xl shadow-xl p-2 mb-6 border border-gray-100">
          <div className="flex space-x-1">
            {[
              { id: 'overview', label: 'Overview', icon: TrendingUp },
              { id: 'tables', label: 'Tables', icon: Users },
              { id: 'analytics', label: 'Analytics', icon: DollarSign }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex-1 py-4 px-6 rounded-2xl font-semibold transition-all duration-300 flex items-center justify-center space-x-2 ${
                  activeTab === id
                    ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg'
                    : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
                }`}
              >
                <Icon size={20} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Main Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Total Tables */}
              <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Total Tables</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">{stats.totalTables}</p>
                    <p className="text-green-600 text-sm mt-1">
                      {stats.occupiedTables} occupied • {stats.totalTables - stats.occupiedTables} available
                    </p>
                  </div>
                  <div className="bg-emerald-100 p-3 rounded-2xl">
                    <Users className="text-emerald-600" size={24} />
                  </div>
                </div>
              </div>

              {/* Active Orders */}
              <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Active Orders</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">{stats.activeOrders}</p>
                    <p className="text-yellow-600 text-sm mt-1">
                      {stats.pendingItems} pending • {stats.preparingItems} cooking
                    </p>
                  </div>
                  <div className="bg-yellow-100 p-3 rounded-2xl">
                    <ShoppingCart className="text-yellow-600" size={24} />
                  </div>
                </div>
              </div>

              {/* Today's Revenue */}
              <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Today's Revenue</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">₹{stats.todayRevenue}</p>
                    <p className="text-green-600 text-sm mt-1">
                      {stats.todayBills} bills generated
                    </p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-2xl">
                    <DollarSign className="text-green-600" size={24} />
                  </div>
                </div>
              </div>

              {/* Kitchen Status */}
              <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm font-medium">Kitchen Status</p>
                    <p className="text-3xl font-bold text-gray-800 mt-2">
                      {stats.pendingItems === 0 ? 'Clear' : 'Busy'}
                    </p>
                    <p className="text-red-600 text-sm mt-1">
                      {stats.pendingItems} items waiting
                    </p>
                  </div>
                  <div className="bg-red-100 p-3 rounded-2xl">
                    <ChefHat className="text-red-600" size={24} />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent Activity */}
              <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-800">Recent Activity</h3>
                  <Clock className="text-gray-400" size={20} />
                </div>
                <div className="space-y-4">
                  {recentActivity.map((activity, index) => (
                    <div key={index} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-colors">
                      <div className={`w-3 h-3 rounded-full ${
                        activity.status === 'active' ? 'bg-yellow-500' : 'bg-green-500'
                      }`}></div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-800">{activity.description}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(activity.time).toLocaleTimeString()}
                        </p>
                      </div>
                      {activity.type === 'order' && (
                        <button
                          onClick={() => navigate('/kitchen')}
                          className="bg-blue-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-600 transition-colors"
                        >
                          View
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
                <h3 className="text-xl font-bold text-gray-800 mb-6">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => navigate('/captain')}
                    className="p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-200 hover:border-emerald-300 transition-all group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-emerald-500 p-2 rounded-xl">
                        <Users className="text-white" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-emerald-800">Take Order</p>
                        <p className="text-sm text-emerald-600">Captain View</p>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigate('/kitchen')}
                    className="p-4 bg-orange-50 rounded-2xl border-2 border-orange-200 hover:border-orange-300 transition-all group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-orange-500 p-2 rounded-xl">
                        <ChefHat className="text-white" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-orange-800">Kitchen</p>
                        <p className="text-sm text-orange-600">Manage Orders</p>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigate('/billing')}
                    className="p-4 bg-blue-50 rounded-2xl border-2 border-blue-200 hover:border-blue-300 transition-all group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-blue-500 p-2 rounded-xl">
                        <Receipt className="text-white" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-blue-800">Billing</p>
                        <p className="text-sm text-blue-600">Print Bills</p>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => navigate('/captain')}
                    className="p-4 bg-purple-50 rounded-2xl border-2 border-purple-200 hover:border-purple-300 transition-all group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="bg-purple-500 p-2 rounded-xl">
                        <Utensils className="text-white" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-purple-800">Menu</p>
                        <p className="text-sm text-purple-600">View Items</p>
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'tables' && (
          <div className="space-y-6">
            {/* Table Controls */}
            <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Table Management</h2>
                  <p className="text-gray-600">Monitor and manage all restaurant tables</p>
                </div>
                
                <div className="flex items-center space-x-4">
                  <select 
                    value={selectedFloor}
                    onChange={(e) => setSelectedFloor(e.target.value)}
                    className="px-4 py-3 rounded-2xl border-2 border-gray-200 focus:border-emerald-500 focus:outline-none transition-colors"
                  >
                    <option value="all">All Floors</option>
                    {Object.keys(floors).map(floor => (
                      <option key={floor} value={floor}>Floor {floor}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Tables Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredTables.map(table => {
                const tableOrders = Object.values(orders).filter(
                  order => order.tableId === table.id && order.status === 'active'
                )
                const totalAmount = tableOrders.reduce((sum, order) => sum + order.total, 0)
                
                return (
                  <div 
                    key={table.id} 
                    className="bg-white rounded-3xl shadow-xl border-2 border-gray-100 overflow-hidden hover:shadow-2xl transition-all duration-300"
                  >
                    {/* Table Header */}
                    <div className={`p-4 ${
                      table.status === 'occupied' 
                        ? 'bg-gradient-to-r from-red-500 to-orange-500' 
                        : 'bg-gradient-to-r from-green-500 to-emerald-500'
                    } text-white`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-bold text-xl">Table {table.number}</h3>
                          <p className="text-white text-opacity-90">Floor {table.floor}</p>
                        </div>
                        <div className="text-right">
                          <div className={`w-4 h-4 rounded-full ${
                            table.status === 'occupied' ? 'bg-red-300' : 'bg-green-300'
                          }`}></div>
                          <p className="text-sm mt-1 bg-white bg-opacity-20 px-2 py-1 rounded-full">
                            {table.status === 'occupied' ? 'Occupied' : 'Available'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Table Info */}
                    <div className="p-4">
                      {table.status === 'occupied' && tableOrders.length > 0 && (
                        <div className="space-y-3">
                          <div className="text-center p-3 bg-yellow-50 rounded-2xl border-2 border-yellow-200">
                            <p className="text-sm text-yellow-700 font-medium">
                              {tableOrders.length} active order{tableOrders.length > 1 ? 's' : ''}
                            </p>
                            <p className="text-lg font-bold text-yellow-800">₹{totalAmount}</p>
                          </div>
                          
                          {tableOrders.map(order => (
                            <div key={order.id} className="border-2 border-gray-100 rounded-2xl p-3">
                              <div className="flex justify-between items-center mb-2">
                                <span className="font-semibold text-gray-800">
                                  Order #{order.orderNumber}
                                </span>
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getOrderStatusColor(order)} text-white`}>
                                  {order.items?.some(item => item.status === 'pending') ? 'Pending' : 
                                   order.items?.some(item => item.status === 'preparing') ? 'Cooking' : 'Ready'}
                                </span>
                              </div>
                              <p className="text-sm text-gray-600">
                                {order.items?.length || 0} items
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {table.status === 'available' && (
                        <div className="text-center py-8">
                          <div className="w-16 h-16 mx-auto bg-green-100 rounded-2xl flex items-center justify-center mb-3">
                            <Users className="text-green-600" size={24} />
                          </div>
                          <p className="text-gray-600">Table is available</p>
                          <button
                            onClick={() => navigate('/captain')}
                            className="mt-3 bg-emerald-500 text-white px-4 py-2 rounded-xl font-semibold hover:bg-emerald-600 transition-colors text-sm"
                          >
                            Take Order
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Empty State */}
            {filteredTables.length === 0 && (
              <div className="text-center py-16 bg-white rounded-3xl shadow-xl border border-gray-100">
                <div className="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
                  <Users className="text-gray-400" size={40} />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-3">No Tables Found</h3>
                <p className="text-gray-600 text-lg">
                  {selectedFloor === 'all' 
                    ? 'No tables configured in the system' 
                    : `No tables found on Floor ${selectedFloor}`
                  }
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Business Analytics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Revenue Card */}
                <div className="p-6 bg-gradient-to-br from-green-50 to-emerald-100 rounded-2xl border-2 border-green-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="bg-green-500 p-2 rounded-xl">
                      <DollarSign className="text-white" size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-green-800">Today's Revenue</p>
                      <p className="text-2xl font-bold text-green-900">₹{stats.todayRevenue}</p>
                    </div>
                  </div>
                  <p className="text-green-700 text-sm">
                    {stats.todayBills} bills generated today
                  </p>
                </div>

                {/* Orders Card */}
                <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl border-2 border-blue-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="bg-blue-500 p-2 rounded-xl">
                      <ShoppingCart className="text-white" size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-blue-800">Active Orders</p>
                      <p className="text-2xl font-bold text-blue-900">{stats.activeOrders}</p>
                    </div>
                  </div>
                  <p className="text-blue-700 text-sm">
                    {stats.pendingItems} items pending preparation
                  </p>
                </div>

                {/* Efficiency Card */}
                <div className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl border-2 border-purple-200">
                  <div className="flex items-center space-x-3 mb-4">
                    <div className="bg-purple-500 p-2 rounded-xl">
                      <TrendingUp className="text-white" size={20} />
                    </div>
                    <div>
                      <p className="font-semibold text-purple-800">Table Occupancy</p>
                      <p className="text-2xl font-bold text-purple-900">
                        {Math.round((stats.occupiedTables / stats.totalTables) * 100)}%
                      </p>
                    </div>
                  </div>
                  <p className="text-purple-700 text-sm">
                    {stats.occupiedTables} of {stats.totalTables} tables occupied
                  </p>
                </div>
              </div>

              {/* Coming Soon Features */}
              <div className="mt-8 p-6 bg-gray-50 rounded-2xl border-2 border-gray-200">
                <div className="text-center">
                  <TrendingUp className="mx-auto text-gray-400 mb-3" size={32} />
                  <h4 className="text-lg font-semibold text-gray-700 mb-2">Advanced Analytics Coming Soon</h4>
                  <p className="text-gray-600">
                    Detailed reports, revenue trends, and performance analytics will be available soon.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
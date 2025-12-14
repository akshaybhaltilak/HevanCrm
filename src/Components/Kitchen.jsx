// src/components/Kitchen.jsx
import React, { useState, useEffect } from 'react'
import { ref, update, onValue, off } from 'firebase/database'
import { database } from '../Firebase/config'
import { Search, Filter, Clock, Users, ChefHat, CheckCircle, Play, AlertCircle, Bell } from 'lucide-react'

const Kitchen = () => {
  const [filter, setFilter] = useState('all') // 'all', 'pending', 'ready'
  const [orders, setOrders] = useState({})
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('time') // 'time', 'table', 'priority'
  const [activeOrder, setActiveOrder] = useState(null)

  // Fetch orders from Firebase
  useEffect(() => {
    const ordersRef = ref(database, 'orders')
    onValue(ordersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setOrders(data)
      }
    })

    return () => off(ordersRef)
  }, [])

  // Filter and process orders
  const getFilteredOrders = () => {
    let filtered = Object.entries(orders).filter(([orderId, order]) => {
      // Only show active orders
      if (order.status !== 'active') return false
      
      // Filter by item status
      if (filter !== 'all') {
        return order.items?.some(item => item.status === filter)
      }
      
      return true
    })

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(([orderId, order]) => 
        order.tableNumber.toString().includes(searchTerm) ||
        order.orderNumber.toString().includes(searchTerm) ||
        order.items?.some(item => 
          item.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    }

    // Sort orders
    filtered.sort(([orderIdA, orderA], [orderIdB, orderB]) => {
      switch (sortBy) {
        case 'time':
          return new Date(orderA.createdAt) - new Date(orderB.createdAt)
        case 'table':
          return orderA.tableNumber - orderB.tableNumber
        case 'priority':
          const priorityA = getOrderPriority(orderA)
          const priorityB = getOrderPriority(orderB)
          return priorityB - priorityA
        default:
          return 0
      }
    })

    return filtered
  }

  const getOrderPriority = (order) => {
    const pendingItems = order.items?.filter(item => item.status === 'pending').length || 0
    const totalPrepTime = order.items?.reduce((sum, item) => {
      if (item.status === 'pending' || item.status === 'preparing') {
        return sum + (item.preparationTime || 0)
      }
      return sum
    }, 0) || 0
    
    return pendingItems * 10 + totalPrepTime
  }

  const updateItemStatus = async (orderId, itemId, status) => {
    const orderRef = ref(database, `orders/${orderId}`)
    const order = orders[orderId]
    
    if (order && order.items) {
      const updatedItems = order.items.map(item => 
        item.id === itemId ? { ...item, status, updatedAt: new Date().toISOString() } : item
      )
      
      try {
        await update(orderRef, {
          items: updatedItems
        })
      } catch (error) {
        console.error('Error updating item status:', error)
        alert('Failed to update item status. Please try again.')
      }
    }
  }

  const startAllItems = async (orderId) => {
    const orderRef = ref(database, `orders/${orderId}`)
    const order = orders[orderId]
    
    if (order && order.items) {
      const updatedItems = order.items.map(item => 
        item.status === 'pending' ? { ...item, status: 'preparing', updatedAt: new Date().toISOString() } : item
      )
      
      try {
        await update(orderRef, {
          items: updatedItems
        })
      } catch (error) {
        console.error('Error starting all items:', error)
        alert('Failed to start items. Please try again.')
      }
    }
  }

  const completeAllItems = async (orderId) => {
    const orderRef = ref(database, `orders/${orderId}`)
    const order = orders[orderId]
    
    if (order && order.items) {
      const updatedItems = order.items.map(item => 
        item.status === 'preparing' ? { ...item, status: 'ready', updatedAt: new Date().toISOString() } : item
      )
      
      try {
        await update(orderRef, {
          items: updatedItems
        })
      } catch (error) {
        console.error('Error completing items:', error)
        alert('Failed to complete items. Please try again.')
      }
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500 text-white'
      case 'preparing': return 'bg-blue-500 text-white'
      case 'ready': return 'bg-green-500 text-white'
      default: return 'bg-gray-500 text-white'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock size={16} />
      case 'preparing': return <ChefHat size={16} />
      case 'ready': return <CheckCircle size={16} />
      default: return <AlertCircle size={16} />
    }
  }

  const getOrderProgress = (order) => {
    const totalItems = order.items?.length || 0
    const completedItems = order.items?.filter(item => item.status === 'ready').length || 0
    
    return totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0
  }

  const getUrgentOrders = () => {
    return Object.entries(orders).filter(([orderId, order]) => {
      if (order.status !== 'active') return false
      const pendingItems = order.items?.filter(item => item.status === 'pending').length || 0
      return pendingItems > 0
    }).length
  }

  const filteredOrders = getFilteredOrders()
  const urgentOrdersCount = getUrgentOrders()

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      {/* Header */}
      <div className="bg-white rounded-3xl shadow-xl p-6 mb-6 border border-gray-100">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
          <div className="flex items-center space-x-4">
            <div className="bg-gradient-to-r from-orange-500 to-red-500 p-3 rounded-2xl">
              <ChefHat className="text-white" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-800 mb-1">Kitchen Dashboard</h1>
              <p className="text-gray-600">Real-time order management system</p>
            </div>
          </div>
          
          {/* Quick Stats */}
          <div className="flex space-x-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {Object.values(orders).filter(order => order.status === 'active').length}
              </div>
              <div className="text-sm text-gray-600">Active Orders</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {Object.values(orders).flatMap(order => order.items || [])
                  .filter(item => item.status === 'pending').length}
              </div>
              <div className="text-sm text-gray-600">Pending Items</div>
            </div>
            {urgentOrdersCount > 0 && (
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600 flex items-center space-x-1">
                  <Bell size={20} />
                  <span>{urgentOrdersCount}</span>
                </div>
                <div className="text-sm text-gray-600">Urgent</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-3xl shadow-xl p-6 mb-6 border border-gray-100">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by table number, order #, or item name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-orange-500 transition-colors text-lg"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <div className="relative">
              <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-orange-500 transition-colors appearance-none bg-white text-lg"
              >
                <option value="all">All Orders</option>
                <option value="pending">Pending Items</option>
                <option value="ready">Ready Items</option>
              </select>
            </div>
          </div>

          {/* Sort Options */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-4 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-orange-500 transition-colors bg-white text-lg"
            >
              <option value="time">Sort by Time</option>
              <option value="table">Sort by Table</option>
              <option value="priority">Sort by Priority</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-6">
        {filteredOrders.map(([orderId, order]) => {
          const pendingItems = order.items?.filter(item => item.status === 'pending').length || 0
          const preparingItems = order.items?.filter(item => item.status === 'preparing').length || 0
          const readyItems = order.items?.filter(item => item.status === 'ready').length || 0
          const progress = getOrderProgress(order)
          
          return (
            <div 
              key={orderId} 
              className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1"
            >
              {/* Order Header */}
              <div className={`p-6 ${
                pendingItems > 0 ? 'bg-gradient-to-r from-orange-500 to-red-500' : 'bg-gradient-to-r from-green-500 to-emerald-500'
              } text-white`}>
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center space-x-3 mb-2">
                      <Users size={20} />
                      <h3 className="font-bold text-xl">Table {order.tableNumber}</h3>
                    </div>
                    <p className="text-white text-opacity-90">Order #{order.orderNumber || orderId.slice(-6)}</p>
                    {order.customerNotes && (
                      <p className="text-sm text-white text-opacity-80 mt-2 bg-white bg-opacity-20 px-3 py-1 rounded-full">
                        📝 {order.customerNotes}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm bg-white bg-opacity-20 px-3 py-1 rounded-full">
                      {new Date(order.createdAt).toLocaleTimeString()}
                    </p>
                    <div className="mt-2 bg-white bg-opacity-20 px-3 py-1 rounded-full text-sm font-semibold">
                      {progress}% Complete
                    </div>
                  </div>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-white bg-opacity-30 rounded-full h-3 mt-4">
                  <div 
                    className="bg-yellow-300 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="p-4 border-b border-gray-100">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className={`p-3 rounded-2xl ${
                    pendingItems > 0 ? 'bg-yellow-50 border-2 border-yellow-200' : 'bg-gray-50'
                  }`}>
                    <div className="text-2xl font-bold text-yellow-600">{pendingItems}</div>
                    <div className="text-sm text-yellow-700 font-medium">Pending</div>
                  </div>
                  <div className={`p-3 rounded-2xl ${
                    preparingItems > 0 ? 'bg-blue-50 border-2 border-blue-200' : 'bg-gray-50'
                  }`}>
                    <div className="text-2xl font-bold text-blue-600">{preparingItems}</div>
                    <div className="text-sm text-blue-700 font-medium">Cooking</div>
                  </div>
                  <div className={`p-3 rounded-2xl ${
                    readyItems > 0 ? 'bg-green-50 border-2 border-green-200' : 'bg-gray-50'
                  }`}>
                    <div className="text-2xl font-bold text-green-600">{readyItems}</div>
                    <div className="text-sm text-green-700 font-medium">Ready</div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="p-4 border-b border-gray-100 bg-gray-50">
                <div className="flex space-x-2">
                  {pendingItems > 0 && (
                    <button
                      onClick={() => startAllItems(orderId)}
                      className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-4 rounded-2xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all flex items-center justify-center space-x-2"
                    >
                      <Play size={18} />
                      <span>Start All ({pendingItems})</span>
                    </button>
                  )}
                  {preparingItems > 0 && (
                    <button
                      onClick={() => completeAllItems(orderId)}
                      className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 px-4 rounded-2xl font-semibold hover:from-green-600 hover:to-green-700 transition-all flex items-center justify-center space-x-2"
                    >
                      <CheckCircle size={18} />
                      <span>Complete All ({preparingItems})</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Order Items */}
              <div className="p-4 space-y-3 max-h-80 overflow-y-auto">
                {order.items?.map((item, index) => (
                  <div 
                    key={item.id} 
                    className={`border-2 rounded-2xl p-4 transition-all duration-300 ${
                      item.status === 'pending' ? 'border-yellow-200 bg-yellow-50 hover:bg-yellow-100' :
                      item.status === 'preparing' ? 'border-blue-200 bg-blue-50 hover:bg-blue-100' :
                      'border-green-200 bg-green-50 hover:bg-green-100'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="flex items-start space-x-3">
                          <span className={`font-bold text-white px-3 py-1 rounded-full text-sm ${
                            item.status === 'pending' ? 'bg-yellow-500' :
                            item.status === 'preparing' ? 'bg-blue-500' :
                            'bg-green-500'
                          }`}>
                            ×{item.quantity}
                          </span>
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-800 text-lg">{item.name}</h4>
                            <p className="text-gray-600 flex items-center space-x-2 mt-1">
                              <Clock size={14} />
                              <span>{item.preparationTime} mins</span>
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Status Controls - Simplified */}
                    <div className="flex space-x-2">
                      {item.status === 'pending' && (
                        <button
                          onClick={() => updateItemStatus(orderId, item.id, 'preparing')}
                          className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all flex items-center justify-center space-x-2"
                        >
                          <Play size={16} />
                          <span>Start Cooking</span>
                        </button>
                      )}
                      {item.status === 'preparing' && (
                        <button
                          onClick={() => updateItemStatus(orderId, item.id, 'ready')}
                          className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-green-600 hover:to-green-700 transition-all flex items-center justify-center space-x-2"
                        >
                          <CheckCircle size={16} />
                          <span>Mark Ready</span>
                        </button>
                      )}
                      {item.status === 'ready' && (
                        <div className="flex-1 text-center">
                          <div className="bg-green-100 text-green-800 py-3 px-4 rounded-xl font-semibold border-2 border-green-300 flex items-center justify-center space-x-2">
                            <CheckCircle size={16} />
                            <span>Ready to Serve</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Order Footer */}
              <div className="p-4 border-t border-gray-100 bg-gray-50">
                <div className="flex justify-between items-center">
                  <div className="text-lg font-bold text-gray-800">
                    Total: <span className="text-orange-600">₹{order.total}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {order.items?.length || 0} items
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl shadow-xl border border-gray-100">
          <div className="w-24 h-24 mx-auto bg-gradient-to-r from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6">
            <ChefHat className="text-gray-400" size={40} />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-3">
            {searchTerm ? 'No matching orders found' : 'Kitchen is clear!'}
          </h3>
          <p className="text-gray-600 text-lg mb-6 max-w-md mx-auto">
            {searchTerm 
              ? `No orders found for "${searchTerm}". Try searching with different terms.`
              : 'All orders have been processed. New orders will appear here automatically.'
            }
          </p>
          {(searchTerm || filter !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('')
                setFilter('all')
              }}
              className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-4 rounded-2xl font-semibold hover:from-orange-600 hover:to-red-600 transition-all text-lg"
            >
              Show All Orders
            </button>
          )}
        </div>
      )}

      {/* Kitchen Stats Footer */}
      {filteredOrders.length > 0 && (
        <div className="mt-8 bg-white rounded-3xl shadow-xl p-6 border border-gray-100">
          <h3 className="text-xl font-bold text-gray-800 mb-4 text-center">Kitchen Overview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-yellow-50 rounded-2xl border-2 border-yellow-200">
              <div className="text-3xl font-bold text-yellow-600">
                {Object.values(orders).flatMap(order => order.items || [])
                  .filter(item => item.status === 'pending').length}
              </div>
              <div className="text-yellow-700 font-medium">Waiting to Start</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-2xl border-2 border-blue-200">
              <div className="text-3xl font-bold text-blue-600">
                {Object.values(orders).flatMap(order => order.items || [])
                  .filter(item => item.status === 'preparing').length}
              </div>
              <div className="text-blue-700 font-medium">In Progress</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-2xl border-2 border-green-200">
              <div className="text-3xl font-bold text-green-600">
                {Object.values(orders).flatMap(order => order.items || [])
                  .filter(item => item.status === 'ready').length}
              </div>
              <div className="text-green-700 font-medium">Ready to Serve</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-2xl border-2 border-gray-200">
              <div className="text-3xl font-bold text-gray-600">
                {Object.values(orders).filter(order => order.status === 'active').length}
              </div>
              <div className="text-gray-700 font-medium">Active Orders</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Kitchen
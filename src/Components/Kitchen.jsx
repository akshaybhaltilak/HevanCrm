import React, { useState, useEffect } from 'react'
import { ref, update, onValue, off } from 'firebase/database'
import { database } from '../Firebase/config'
import { Search, Filter, Clock, Users, ChefHat, CheckCircle, Play, AlertCircle, Bell, Flame, TrendingUp, Zap, RefreshCw, SortAsc, SortDesc } from 'lucide-react'

const Kitchen = () => {
  const [filter, setFilter] = useState('all') // 'all', 'pending', 'ready'
  const [orders, setOrders] = useState({})
  const [searchTerm, setSearchTerm] = useState('')
  const [sortBy, setSortBy] = useState('time') // 'time', 'table', 'priority'
  const [sortOrder, setSortOrder] = useState('asc') // 'asc', 'desc'
  const [lastUpdated, setLastUpdated] = useState(new Date())

  useEffect(() => {
    const ordersRef = ref(database, 'orders')
    onValue(ordersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setOrders(data)
        setLastUpdated(new Date())
      }
    })

    return () => off(ordersRef)
  }, [])

  const getFilteredOrders = () => {
    let filtered = Object.entries(orders).filter(([orderId, order]) => {
      if (order.status !== 'active') return false
      
      if (filter !== 'all') {
        return order.items?.some(item => item.status === filter)
      }
      
      return true
    })

    if (searchTerm) {
      filtered = filtered.filter(([orderId, order]) => 
        order.tableNumber.toString().includes(searchTerm) ||
        order.orderNumber?.toString().includes(searchTerm) ||
        order.items?.some(item => 
          item.name.toLowerCase().includes(searchTerm.toLowerCase())
        )
      )
    }

    filtered.sort(([orderIdA, orderA], [orderIdB, orderB]) => {
      let comparison = 0
      
      switch (sortBy) {
        case 'time':
          comparison = new Date(orderA.createdAt) - new Date(orderB.createdAt)
          break
        case 'table':
          comparison = (orderA.tableNumber || 0) - (orderB.tableNumber || 0)
          break
        case 'priority':
          const priorityA = getOrderPriority(orderA)
          const priorityB = getOrderPriority(orderB)
          comparison = priorityB - priorityA
          break
        default:
          comparison = 0
      }

      return sortOrder === 'asc' ? comparison : -comparison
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
          items: updatedItems,
          updatedAt: new Date().toISOString()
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
          items: updatedItems,
          updatedAt: new Date().toISOString()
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
          items: updatedItems,
          updatedAt: new Date().toISOString()
        })
      } catch (error) {
        console.error('Error completing items:', error)
        alert('Failed to complete items. Please try again.')
      }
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

  const getKitchenStats = () => {
    const allItems = Object.values(orders).flatMap(order => order.items || [])
    const activeOrders = Object.values(orders).filter(order => order.status === 'active')
    
    return {
      pending: allItems.filter(item => item.status === 'pending').length,
      preparing: allItems.filter(item => item.status === 'preparing').length,
      ready: allItems.filter(item => item.status === 'ready').length,
      activeOrders: activeOrders.length,
      totalItems: allItems.length,
      avgCompletion: activeOrders.length > 0 ? 
        Math.round(activeOrders.reduce((sum, order) => sum + getOrderProgress(order), 0) / activeOrders.length) : 0
    }
  }

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')
  }

  const stats = getKitchenStats()
  const filteredOrders = getFilteredOrders()
  const urgentOrdersCount = getUrgentOrders()

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-emerald-200 p-4 mb-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-500 rounded-xl flex items-center justify-center shadow-md">
                <ChefHat className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-emerald-800">Kitchen Dashboard</h1>
                <div className="flex items-center gap-2 text-sm text-emerald-600">
                  <span>Real-time updates</span>
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                  <span className="text-xs">Updated: {lastUpdated.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {urgentOrdersCount > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg">
                  <AlertCircle size={16} />
                  <span className="font-medium">{urgentOrdersCount} urgent</span>
                </div>
              )}
              <div className="text-right">
                <div className="text-sm text-emerald-600">Active Orders</div>
                <div className="text-xl font-bold text-emerald-800">{stats.activeOrders}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-emerald-600">{stats.pending}</div>
                <div className="text-sm text-emerald-700">Pending</div>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                <Clock className="text-emerald-500" size={20} />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-emerald-600">{stats.preparing}</div>
                <div className="text-sm text-emerald-700">Cooking</div>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                <ChefHat className="text-emerald-500" size={20} />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-emerald-600">{stats.ready}</div>
                <div className="text-sm text-emerald-700">Ready</div>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                <CheckCircle className="text-emerald-500" size={20} />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-emerald-600">{stats.avgCompletion}%</div>
                <div className="text-sm text-emerald-700">Completion</div>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center">
                <TrendingUp className="text-emerald-500" size={20} />
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl border border-emerald-100 p-4 mb-4 shadow-sm">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-emerald-400" size={18} />
                <input
                  type="text"
                  placeholder="Search by table number, order #, or item..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-emerald-200 rounded-lg focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 transition-colors"
                />
              </div>
            </div>

            {/* Filter and Sort */}
            <div className="flex gap-2">
              <div className="relative flex-1 min-w-32">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-emerald-400" size={16} />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 border border-emerald-200 rounded-lg focus:outline-none focus:border-emerald-500 appearance-none bg-white text-emerald-700"
                >
                  <option value="all">All Orders</option>
                  <option value="pending">Pending Only</option>
                  <option value="ready">Ready Only</option>
                </select>
              </div>

              <div className="relative flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2.5 border border-emerald-200 rounded-lg focus:outline-none focus:border-emerald-500 bg-white min-w-32 text-emerald-700"
                >
                  <option value="time">By Time</option>
                  <option value="table">By Table</option>
                  <option value="priority">By Priority</option>
                </select>
                <button
                  onClick={toggleSortOrder}
                  className="w-10 h-10 border border-emerald-200 rounded-lg flex items-center justify-center hover:bg-emerald-50 transition-colors"
                  title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
                >
                  {sortOrder === 'asc' ? <SortAsc size={18} className="text-emerald-500" /> : <SortDesc size={18} className="text-emerald-500" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Orders Grid */}
        {filteredOrders.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredOrders.map(([orderId, order]) => {
              const pendingItems = order.items?.filter(item => item.status === 'pending').length || 0
              const preparingItems = order.items?.filter(item => item.status === 'preparing').length || 0
              const readyItems = order.items?.filter(item => item.status === 'ready').length || 0
              const progress = getOrderProgress(order)
              
              return (
                <div 
                  key={orderId} 
                  className="bg-white rounded-xl border border-emerald-100 overflow-hidden hover:shadow-md transition-all duration-200"
                >
                  {/* Order Header */}
                  <div className={`p-4 ${pendingItems > 0 ? 'bg-gradient-to-r from-emerald-500 to-green-500' : 'bg-gradient-to-r from-emerald-400 to-emerald-600'} text-white`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                          <Users size={16} />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">Table {order.tableNumber}</h3>
                          <p className="text-sm text-white/90">Order #{order.orderNumber || orderId.slice(-4)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs opacity-90">{new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                        <div className="text-sm font-semibold mt-1">{progress}% complete</div>
                      </div>
                    </div>
                    
                    {/* Progress Bar */}
                    <div className="w-full bg-white/30 rounded-full h-2">
                      <div 
                        className="bg-white h-2 rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="p-3 border-b border-emerald-100 bg-emerald-50">
                    <div className="flex gap-2">
                      {pendingItems > 0 && (
                        <button
                          onClick={() => startAllItems(orderId)}
                          className="flex-1 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition-colors text-sm flex items-center justify-center gap-2"
                        >
                          <Play size={14} />
                          Start All ({pendingItems})
                        </button>
                      )}
                      {preparingItems > 0 && (
                        <button
                          onClick={() => completeAllItems(orderId)}
                          className="flex-1 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors text-sm flex items-center justify-center gap-2"
                        >
                          <CheckCircle size={14} />
                          Complete All ({preparingItems})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Order Summary */}
                  <div className="p-3 border-b border-emerald-100">
                    <div className="flex justify-between items-center mb-3">
                      <div>
                        <div className="text-sm text-emerald-700">Total Amount</div>
                        <div className="text-lg font-bold text-emerald-800">₹{order.total}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm text-emerald-700">Items</div>
                        <div className="text-lg font-bold text-emerald-800">{order.items?.length || 0}</div>
                      </div>
                    </div>
                    
                    {/* Status Badges */}
                    <div className="flex justify-between">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${pendingItems > 0 ? 'bg-yellow-100 text-yellow-700' : 'bg-emerald-50 text-emerald-600'}`}>
                        ⏱️ {pendingItems} pending
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${preparingItems > 0 ? 'bg-blue-100 text-blue-700' : 'bg-emerald-50 text-emerald-600'}`}>
                        👨‍🍳 {preparingItems} cooking
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${readyItems > 0 ? 'bg-green-100 text-green-700' : 'bg-emerald-50 text-emerald-600'}`}>
                        ✅ {readyItems} ready
                      </span>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="p-3 max-h-56 overflow-y-auto">
                    <div className="space-y-2">
                      {order.items?.map((item, index) => (
                        <div 
                          key={item.id} 
                          className={`p-3 rounded-lg border ${
                            item.status === 'pending' ? 'border-yellow-200 bg-yellow-50' :
                            item.status === 'preparing' ? 'border-blue-200 bg-blue-50' :
                            'border-green-200 bg-green-100'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-emerald-800 bg-white px-2 py-0.5 rounded">{item.quantity}x</span>
                              <span className="font-medium text-emerald-800">{item.name}</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-emerald-600">
                              <Clock size={12} />
                              <span>{item.preparationTime}m</span>
                            </div>
                          </div>
                          
                          <div className="flex gap-2">
                            {item.status === 'pending' && (
                              <button
                                onClick={() => updateItemStatus(orderId, item.id, 'preparing')}
                                className="flex-1 py-2 bg-emerald-500 text-white rounded text-sm font-medium hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2"
                              >
                                <Play size={12} />
                                Start Cooking
                              </button>
                            )}
                            {item.status === 'preparing' && (
                              <button
                                onClick={() => updateItemStatus(orderId, item.id, 'ready')}
                                className="flex-1 py-2 bg-emerald-600 text-white rounded text-sm font-medium hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
                              >
                                <CheckCircle size={12} />
                                Mark Ready
                              </button>
                            )}
                            {item.status === 'ready' && (
                              <div className="flex-1 py-2 bg-green-100 text-green-700 rounded text-sm font-medium flex items-center justify-center gap-2 border border-green-300">
                                <CheckCircle size={12} />
                                Ready to Serve
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-xl border border-emerald-100 p-8 text-center shadow-sm">
            <div className="w-20 h-20 mx-auto bg-emerald-50 rounded-full flex items-center justify-center mb-4">
              <ChefHat className="text-emerald-400" size={28} />
            </div>
            <h3 className="text-xl font-bold text-emerald-800 mb-2">
              {searchTerm ? 'No matching orders' : 'Kitchen is Clear'}
            </h3>
            <p className="text-emerald-600 mb-6">
              {searchTerm 
                ? `No orders found for "${searchTerm}"`
                : 'All orders have been processed. New orders will appear automatically.'
              }
            </p>
            {(searchTerm || filter !== 'all') && (
              <button
                onClick={() => {
                  setSearchTerm('')
                  setFilter('all')
                }}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-green-500 text-white rounded-lg font-medium hover:from-emerald-600 hover:to-green-600 transition-all shadow-sm"
              >
                Show All Orders
              </button>
            )}
          </div>
        )}

        {/* Live Kitchen Status */}
        <div className="mt-6 bg-white rounded-xl border border-emerald-100 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <h3 className="font-bold text-emerald-800">Live Kitchen Status</h3>
            </div>
            <div className="text-sm text-emerald-600">
              Updated: {lastUpdated.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-emerald-50 rounded-lg border border-emerald-100">
              <div className="text-2xl font-bold text-emerald-600">{stats.pending}</div>
              <div className="text-sm text-emerald-700">Awaiting Preparation</div>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg border border-emerald-100">
              <div className="text-2xl font-bold text-emerald-600">{stats.preparing}</div>
              <div className="text-sm text-emerald-700">In Preparation</div>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg border border-emerald-100">
              <div className="text-2xl font-bold text-emerald-600">{stats.ready}</div>
              <div className="text-sm text-emerald-700">Ready for Service</div>
            </div>
            <div className="text-center p-3 bg-emerald-50 rounded-lg border border-emerald-100">
              <div className="text-2xl font-bold text-emerald-600">{stats.avgCompletion}%</div>
              <div className="text-sm text-emerald-700">Overall Completion</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Kitchen
import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ref, push, update, onValue, off } from 'firebase/database'
import { database } from '../Firebase/config'
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  Send, 
  CheckCircle, 
  ArrowLeft, 
  Search, 
  Clock, 
  TrendingUp, 
  X, 
  Receipt, 
  Printer,
  Users,
  Table,
  ChevronRight,
  Building,
  ArrowUp,
  ArrowDown,
  Package,
  DollarSign,
  Sparkles
} from 'lucide-react'

const Captain = () => {
  const [activeCategory, setActiveCategory] = useState('starters')
  const [selectedItems, setSelectedItems] = useState([])
  const [selectedTable, setSelectedTable] = useState(null)
  const [customerNotes, setCustomerNotes] = useState('')
  const [tables, setTables] = useState({})
  const [searchTerm, setSearchTerm] = useState('')
  const [isOrderPlaced, setIsOrderPlaced] = useState(false)
  const [showBillSentToast, setShowBillSentToast] = useState(false)
  const [activeOrders, setActiveOrders] = useState({})
  const [currentStep, setCurrentStep] = useState('selectTable')
  const [showOrderSummary, setShowOrderSummary] = useState(false)
  const [showCompleteOrderModal, setShowCompleteOrderModal] = useState(false)
  const [showPrintReceiptModal, setShowPrintReceiptModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [selectedFloor, setSelectedFloor] = useState('1')
  const [expandedFloors, setExpandedFloors] = useState(['1']) // Start with first floor expanded
  const navigate = useNavigate()

  // Floor configuration - 3 floors with 6 tables each
  const floorConfig = [
    { id: '1', label: 'Ground Floor', tables: [1, 2, 3, 4, 5, 6] },
    { id: '2', label: 'First Floor', tables: [7, 8, 9, 10, 11, 12] },
    { id: '3', label: 'Second Floor', tables: [13, 14, 15, 16, 17, 18] }
  ]

  const [menuItems, setMenuItems] = useState({})

  useEffect(() => {
    const menuRef = ref(database, 'menuItems')
    
    const unsubscribe = onValue(menuRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const groupedItems = Object.entries(data).reduce((acc, [id, item]) => {
          if (!acc[item.category]) {
            acc[item.category] = []
          }
          acc[item.category].push({ id, ...item })
          return acc
        }, {})
        setMenuItems(groupedItems)
      }
    })

    return () => off(menuRef)
  }, [])

  useEffect(() => {
    const tablesRef = ref(database, 'tables')
    const ordersRef = ref(database, 'orders')

    const unsubscribeTables = onValue(tablesRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setTables(data)
      }
    })

    const unsubscribeOrders = onValue(ordersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setActiveOrders(data)
      }
    })

    return () => {
      off(tablesRef)
      off(ordersRef)
    }
  }, [])

  // Get floor stats
  const getFloorStats = (floorTables) => {
    const floorTableNumbers = floorTables.map(table => `table-${table}`)
    
    const occupiedTables = floorTableNumbers.filter(tableId => 
      tables[tableId]?.status === 'occupied'
    ).length
    
    const activeOrdersCount = floorTableNumbers.reduce((count, tableId) => {
      const tableOrders = Object.values(activeOrders).filter(order => 
        order.tableId === tableId && order.status === 'active'
      )
      return count + tableOrders.length
    }, 0)
    
    const totalRevenue = floorTableNumbers.reduce((sum, tableId) => {
      const tableOrders = Object.values(activeOrders).filter(order => 
        order.tableId === tableId && order.status === 'active'
      )
      return sum + tableOrders.reduce((orderSum, order) => orderSum + (order.total || 0), 0)
    }, 0)

    return {
      totalTables: floorTables.length,
      occupiedTables,
      activeOrdersCount,
      totalRevenue
    }
  }

  const filteredMenuItems = Object.keys(menuItems).reduce((acc, category) => {
    const filtered = menuItems[category].filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    if (filtered.length > 0) acc[category] = filtered
    return acc
  }, {})

  const getTableStatus = (tableNumber) => {
    const tableId = `table-${tableNumber}`
    return tables[tableId]?.status || 'available'
  }

  const getTableOrders = (tableNumber) => {
    const tableId = `table-${tableNumber}`
    return Object.entries(activeOrders)
      .filter(([orderId, order]) => order.tableId === tableId && order.status === 'active')
      .map(([orderId, order]) => ({ id: orderId, ...order }))
  }

  const getActiveOrdersCount = (tableNumber) => {
    return getTableOrders(tableNumber).length
  }

  const getTotalTableAmount = (tableNumber) => {
    const orders = getTableOrders(tableNumber)
    return orders.reduce((sum, order) => sum + (order.total || 0), 0)
  }

  const handleTableSelect = (tableNumber) => {
    const table = { 
      id: `table-${tableNumber}`, 
      number: tableNumber,
      floor: Math.ceil(tableNumber / 6).toString() // Calculate floor from table number
    }
    setSelectedTable(table)
    setCurrentStep('addItems')
  }

  const toggleFloor = (floorId) => {
    setExpandedFloors(prev => 
      prev.includes(floorId) 
        ? prev.filter(id => id !== floorId)
        : [...prev, floorId]
    )
  }

  const addToOrder = (item) => {
    const existingItem = selectedItems.find(i => i.id === item.id)
    if (existingItem) {
      setSelectedItems(selectedItems.map(i =>
        i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
      ))
    } else {
      setSelectedItems([...selectedItems, { 
        ...item, 
        quantity: 1, 
        status: 'pending',
        addedAt: new Date().toISOString()
      }])
    }
  }

  const removeFromOrder = (itemId) => {
    setSelectedItems(selectedItems.filter(item => item.id !== itemId))
  }

  const updateQuantity = (itemId, quantity) => {
    if (quantity === 0) {
      removeFromOrder(itemId)
    } else {
      setSelectedItems(selectedItems.map(item =>
        item.id === itemId ? { ...item, quantity } : item
      ))
    }
  }

  const clearCurrentOrder = () => {
    setSelectedItems([])
    setCustomerNotes('')
  }

  const submitOrder = async () => {
    if (!selectedTable || selectedItems.length === 0) {
      alert('Please select a table and add items to order')
      return
    }

    setLoading(true)

    const orderData = {
      tableId: selectedTable.id,
      tableNumber: selectedTable.number,
      floor: selectedTable.floor,
      items: selectedItems.map(item => ({
        ...item,
        status: 'pending',
        kitchenStatus: 'pending'
      })),
      status: 'active',
      createdAt: new Date().toISOString(),
      customerNotes: customerNotes,
      total: totalAmount,
      orderNumber: Math.floor(1000 + Math.random() * 9000),
      captain: 'Captain',
      isNew: true
    }

    try {
      const ordersRef = ref(database, 'orders')
      const newOrderRef = await push(ordersRef, orderData)

      const tableRef = ref(database, `tables/${selectedTable.id}`)
      await update(tableRef, {
        status: 'occupied',
        floor: selectedTable.floor,
        lastOrderAt: new Date().toISOString()
      })

      setIsOrderPlaced(true)
      setShowOrderSummary(false)
      clearCurrentOrder()
      
      setTimeout(() => {
        setIsOrderPlaced(false)
      }, 3000)
      
    } catch (error) {
      console.error('Error placing order:', error)
      alert('Failed to place order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const completeTableOrder = async () => {
    setLoading(true)

    try {
      const tableOrders = Object.entries(activeOrders)
        .filter(([orderId, order]) => order.tableId === selectedTable.id && order.status === 'active')

      const finalBill = {
        tableId: selectedTable.id,
        tableNumber: selectedTable.number,
        floor: selectedTable.floor,
        orders: tableOrders.map(([orderId, order]) => ({
          orderId,
          orderNumber: order.orderNumber,
          items: order.items,
          total: order.total,
          createdAt: order.createdAt
        })),
        finalTotal: tableOrders.reduce((sum, [_, order]) => sum + (order.total || 0), 0),
        completedAt: new Date().toISOString(),
        billNumber: Math.floor(10000 + Math.random() * 90000)
      }

      const billsRef = ref(database, 'bills')
      const newBillRef = await push(billsRef, finalBill)
      const billId = newBillRef.key

      for (const [orderId] of tableOrders) {
        const orderRef = ref(database, `orders/${orderId}`)
        await update(orderRef, {
          status: 'closed',
          closedAt: new Date().toISOString(),
        })
      }

      const tableRef = ref(database, `tables/${selectedTable.id}`)
      await update(tableRef, {
        status: 'available',
        currentOrder: null,
        currentBill: {
          id: billId,
          billNumber: finalBill.billNumber,
          finalTotal: finalBill.finalTotal,
          createdAt: finalBill.completedAt
        },
        lastCompletedAt: new Date().toISOString()
      })

      setShowBillSentToast(true)
      setTimeout(() => setShowBillSentToast(false), 4000)
      
    } catch (error) {
      console.error('Error completing table order:', error)
      alert('Failed to complete table order. Please try again.')
    } finally {
      setLoading(false)
      setShowCompleteOrderModal(false)
    }
  }

  const totalAmount = selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0)
  const totalItems = selectedItems.reduce((sum, item) => sum + item.quantity, 0)

  const renderOrderSummaryModal = () => (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl animate-scaleIn">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <ShoppingCart size={20} className="text-emerald-600" />
            </div>
            <div>
              <h3 className="font-bold text-gray-800">Order Summary</h3>
              <p className="text-sm text-gray-500">Table {selectedTable?.number} • Floor {selectedTable?.floor}</p>
            </div>
          </div>
          <button
            onClick={() => setShowOrderSummary(false)}
            className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 max-h-64 overflow-y-auto">
          <div className="space-y-2">
            {selectedItems.map(item => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{item.emoji}</span>
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-sm text-gray-500">₹{item.price} × {item.quantity}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-emerald-600">₹{item.price * item.quantity}</span>
                  <button
                    onClick={() => removeFromOrder(item.id)}
                    className="w-7 h-7 bg-red-50 hover:bg-red-100 rounded flex items-center justify-center transition-colors"
                  >
                    <Trash2 size={14} className="text-red-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-gray-100 space-y-3">
          <textarea
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            placeholder="Add special instructions or notes..."
            className="w-full p-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 resize-none"
            rows="2"
          />

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Amount</p>
              <p className="text-xl font-bold text-emerald-600">₹{totalAmount}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={clearCurrentOrder}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Clear
              </button>
              <button
                onClick={submitOrder}
                disabled={loading}
                className="px-4 py-2 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send size={16} />
                    <span>Send to Kitchen</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  const renderPrintReceiptModal = () => (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl animate-scaleIn">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Printer size={20} className="text-blue-600" />
            </div>
            <div>
              <h3 className="font-bold text-gray-800">Print Receipt</h3>
              <p className="text-sm text-gray-500">Table {selectedTable?.number}</p>
            </div>
          </div>
          <button
            onClick={() => setShowPrintReceiptModal(false)}
            className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm font-medium text-gray-700 mb-2">Printer Required</p>
            <p className="text-xs text-gray-500">Connect to RPD-588 thermal printer to print receipt</p>
          </div>

          <div className="space-y-3">
            <button
              onClick={printReceipt}
              disabled={loading}
              className="w-full py-3 bg-emerald-500 text-white rounded-lg font-medium hover:bg-emerald-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Printer size={18} />
                  <span>Print Receipt</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  const renderTableSelection = () => (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-6">
        <div className="flex items-center justify-center gap-3 mb-2">
          <Building size={24} className="text-emerald-600" />
          <h1 className="text-2xl font-bold text-gray-800">Select Table</h1>
        </div>
        <p className="text-gray-500">Choose a table to start taking orders</p>
      </div>

      {/* Floor Navigation Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {floorConfig.map(floor => (
          <button
            key={floor.id}
            onClick={() => {
              setSelectedFloor(floor.id)
              if (!expandedFloors.includes(floor.id)) {
                setExpandedFloors([floor.id])
              }
            }}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-all ${
              selectedFloor === floor.id
                ? 'bg-emerald-500 text-white shadow-sm'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {floor.label}
          </button>
        ))}
      </div>

      {/* Floors List */}
      <div className="space-y-4">
        {floorConfig.map(floor => {
          const stats = getFloorStats(floor.tables)
          const isExpanded = expandedFloors.includes(floor.id)
          
          return (
            <div key={floor.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              {/* Floor Header */}
              <button
                onClick={() => toggleFloor(floor.id)}
                className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    floor.id === '1' ? 'bg-emerald-100' : 
                    floor.id === '2' ? 'bg-blue-100' : 
                    'bg-purple-100'
                  }`}>
                    <Building size={20} className={
                      floor.id === '1' ? 'text-emerald-600' : 
                      floor.id === '2' ? 'text-blue-600' : 
                      'text-purple-600'
                    } />
                  </div>
                  <div className="text-left">
                    <h3 className="font-bold text-gray-800">{floor.label}</h3>
                    <div className="flex items-center gap-4 text-sm text-gray-500">
                      <span className="flex items-center gap-1">
                        <Table size={14} />
                        {stats.occupiedTables}/{stats.totalTables} occupied
                      </span>
                      <span className="flex items-center gap-1">
                        <Package size={14} />
                        {stats.activeOrdersCount} orders
                      </span>
                      {stats.totalRevenue > 0 && (
                        <span className="flex items-center gap-1">
                          <DollarSign size={14} />
                          ₹{stats.totalRevenue}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isExpanded ? (
                    <ArrowUp size={18} className="text-gray-400" />
                  ) : (
                    <ArrowDown size={18} className="text-gray-400" />
                  )}
                </div>
              </button>

              {/* Floor Tables - Expanded View */}
              {isExpanded && (
                <div className="p-4 border-t border-gray-100">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {floor.tables.map(tableNumber => {
                      const status = getTableStatus(tableNumber)
                      const isOccupied = status === 'occupied'
                      const ordersCount = getActiveOrdersCount(tableNumber)
                      const tableAmount = getTotalTableAmount(tableNumber)
                      
                      return (
                        <button
                          key={tableNumber}
                          onClick={() => handleTableSelect(tableNumber)}
                          className={`group relative p-4 rounded-lg border transition-all duration-200 hover:scale-105 active:scale-95 ${
                            isOccupied 
                              ? 'bg-red-50 border-red-200 hover:border-red-300' 
                              : 'bg-emerald-50 border-emerald-200 hover:border-emerald-300'
                          }`}
                        >
                          <div className="text-center">
                            <div className={`w-12 h-12 mx-auto mb-2 rounded-lg flex items-center justify-center shadow-sm ${
                              isOccupied ? 'bg-red-100' : 'bg-white'
                            }`}>
                              <Table className={isOccupied ? "text-red-500" : "text-emerald-500"} size={24} />
                            </div>
                            <div className="font-semibold text-gray-800 mb-1">Table {tableNumber}</div>
                            <div className={`text-xs px-2 py-1 rounded-full font-medium ${
                              isOccupied ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'
                            }`}>
                              {isOccupied ? 'Occupied' : 'Available'}
                            </div>

                            {isOccupied && ordersCount > 0 && (
                              <div className="mt-2 space-y-1">
                                <div className="text-xs text-gray-600">{ordersCount} order{ordersCount > 1 ? 's' : ''}</div>
                                <div className="text-xs font-semibold text-yellow-600 flex items-center justify-center gap-1">
                                  <DollarSign size={10} />
                                  ₹{tableAmount}
                                </div>
                              </div>
                            )}
                          </div>

                          {ordersCount > 0 && (
                            <div className="absolute -top-2 -right-2 w-5 h-5 bg-yellow-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
                              {ordersCount}
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )

  const renderOrderTaking = () => (
    <div className="h-full flex flex-col">
      {/* Sticky Header */}
      <div className="sticky top-0 z-10 p-10 bg-white border-b border-gray-100 shadow-sm">
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => {
                setCurrentStep('selectTable')
                clearCurrentOrder()
              }}
              className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-medium text-sm transition-colors"
            >
              <ArrowLeft size={18} />
              <span>Back to Tables</span>
            </button>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-2">
                <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <Table size={18} className="text-emerald-600" />
                </div>
                <div>
                  <h2 className="font-bold text-gray-800">Table {selectedTable?.number}</h2>
                  <p className="text-xs text-gray-500">
                    Floor {selectedTable?.floor} • {getActiveOrdersCount(selectedTable?.number)} active order{getActiveOrdersCount(selectedTable?.number) !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {getActiveOrdersCount(selectedTable?.number) > 0 && (
                <button
                  onClick={() => setShowCompleteOrderModal(true)}
                  className="w-8 h-8 bg-green-100 hover:bg-green-200 rounded-lg flex items-center justify-center transition-colors"
                  title="Generate Bill"
                >
                  <Receipt size={16} className="text-green-600" />
                </button>
              )}
              
              <button
                onClick={() => setShowOrderSummary(true)}
                className="relative w-8 h-8 bg-emerald-100 hover:bg-emerald-200 rounded-lg flex items-center justify-center transition-colors"
                disabled={selectedItems.length === 0}
              >
                <ShoppingCart size={16} className="text-emerald-600" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search menu items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 pb-3 overflow-x-auto">
          <div className="flex gap-2">
            {Object.keys(menuItems).map(category => (
              <button
                key={category}
                onClick={() => setActiveCategory(category)}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap transition-all ${
                  activeCategory === category
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu Items Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(searchTerm ? filteredMenuItems[activeCategory] : menuItems[activeCategory])?.map(item => {
            const inCart = selectedItems.find(i => i.id === item.id)
            
            return (
              <div
                key={item.id}
                className="bg-white rounded-xl border border-gray-200 hover:border-emerald-300 transition-colors overflow-hidden group"
              >
                <div className="p-3">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-2xl">{item.emoji}</span>
                        {item.popular && (
                          <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                            <Sparkles size={10} />
                            Popular
                          </span>
                        )}
                      </div>
                      <h3 className="font-semibold text-gray-800 mb-1">{item.name}</h3>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Clock size={12} />
                        <span>{item.preparationTime} min</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-emerald-600">₹{item.price}</div>
                    </div>
                  </div>

                  {inCart ? (
                    <div className="flex items-center justify-between bg-emerald-50 rounded-lg p-1.5">
                      <button
                        onClick={() => updateQuantity(item.id, inCart.quantity - 1)}
                        className="w-8 h-8 bg-white rounded flex items-center justify-center hover:bg-gray-50 transition-colors shadow-sm"
                      >
                        <Minus size={14} className="text-emerald-600" />
                      </button>
                      <span className="font-semibold text-emerald-600 px-2">{inCart.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, inCart.quantity + 1)}
                        className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center hover:bg-emerald-600 transition-colors shadow-sm"
                      >
                        <Plus size={14} className="text-white" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToOrder(item)}
                      className="w-full py-2 bg-emerald-50 text-emerald-600 rounded-lg font-medium hover:bg-emerald-100 transition-colors text-sm flex items-center justify-center gap-2"
                    >
                      <Plus size={14} />
                      <span>Add to Order</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {searchTerm && Object.keys(filteredMenuItems).length === 0 && (
          <div className="text-center py-12">
            <Search className="mx-auto text-gray-400 mb-3" size={32} />
            <p className="text-gray-600">No items found</p>
            <p className="text-sm text-gray-500">Try a different search term</p>
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      {selectedItems.length > 0 && !showOrderSummary && (
        <div className="sticky bottom-4 px-4">
          <button
            onClick={() => setShowOrderSummary(true)}
            className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-3 rounded-xl font-medium shadow-lg hover:shadow-emerald-200 transition-all flex items-center justify-between px-4"
          >
            <div className="flex items-center gap-2">
              <ShoppingCart size={18} />
              <span>{totalItems} items</span>
            </div>
            <div className="flex items-center gap-2">
              <span>₹{totalAmount}</span>
              <ChevronRight size={18} />
            </div>
          </button>
        </div>
      )}

      {/* Modals */}
      {showOrderSummary && renderOrderSummaryModal()}
      {showPrintReceiptModal && renderPrintReceiptModal()}

      {/* Complete Order Modal */}
      {showCompleteOrderModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl animate-scaleIn">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Receipt size={20} className="text-green-600" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-800">Complete Order</h3>
                  <p className="text-sm text-gray-500">Table {selectedTable?.number} • Floor {selectedTable?.floor}</p>
                </div>
              </div>
              <button
                onClick={() => setShowCompleteOrderModal(false)}
                className="w-8 h-8 hover:bg-gray-100 rounded-lg flex items-center justify-center transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 max-h-64 overflow-y-auto">
              <div className="space-y-3">
                {getTableOrders(selectedTable?.number).map((order) => (
                  <div key={order.id} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium text-gray-800">Order #{order.orderNumber}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {order.items?.map((item, index) => (
                        <div key={index} className="flex items-center justify-between text-sm">
                          <span className="text-gray-600">{item.quantity}x {item.name}</span>
                          <span className="font-medium">₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-gray-100 space-y-3">
              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-800">Total Amount</span>
                  <span className="text-xl font-bold text-emerald-600">₹{getTotalTableAmount(selectedTable?.number)}</span>
                </div>
              </div>

              <button
                onClick={completeTableOrder}
                disabled={loading}
                className="w-full py-3 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle size={18} />
                    <span>Generate Bill & Close Table</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      {/* <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-lg flex items-center justify-center">
                <Users className="text-white" size={20} />
              </div>
              <div>
                <h1 className="font-bold text-gray-800">Captain</h1>
                <p className="text-sm text-gray-500">Floor-wise table management</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/')}
              className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </div> */}

      {/* Toasts */}
      {isOrderPlaced && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
          <div className="bg-white rounded-lg shadow-lg border border-emerald-200 p-3 flex items-center gap-2 animate-slideDown">
            <CheckCircle className="text-emerald-500" size={20} />
            <span className="font-medium text-gray-800">Order sent to kitchen!</span>
          </div>
        </div>
      )}

      {showBillSentToast && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50">
          <div className="bg-white rounded-lg shadow-lg border border-green-200 p-3 flex items-center gap-2 animate-slideDown">
            <CheckCircle className="text-green-500" size={20} />
            <span className="font-medium text-gray-800">Bill generated successfully!</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-4">
        {currentStep === 'selectTable' ? renderTableSelection() : renderOrderTaking()}
      </div>

      <style>{`
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        
        @keyframes slideDown {
          from { transform: translate(-50%, -20px); opacity: 0; }
          to { transform: translate(-50%, 0); opacity: 1; }
        }
        
        .animate-scaleIn {
          animation: scaleIn 0.2s ease-out;
        }
        
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}

export default Captain
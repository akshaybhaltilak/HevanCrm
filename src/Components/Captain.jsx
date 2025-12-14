import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ref, push, update, onValue, off, remove } from 'firebase/database'
import { database } from '../Firebase/config'
import { ShoppingCart, Plus, Minus, Trash2, Send, CheckCircle, ArrowLeft, Search, Clock, TrendingUp, X, Receipt, Printer } from 'lucide-react'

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
  const [printing, setPrinting] = useState(false)
  const [bluetoothConnected, setBluetoothConnected] = useState(false)
  const navigate = useNavigate()

  // Global Bluetooth connection state
  const [bluetoothConnection, setBluetoothConnection] = useState({
    device: null,
    characteristic: null,
    connected: false
  })

  // Fetch menu items from Firebase
  const [menuItems, setMenuItems] = useState({})

  useEffect(() => {
    const menuRef = ref(database, 'menuItems')
    
    const unsubscribe = onValue(menuRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        // Group menu items by category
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

  // Fetch tables and orders data from Firebase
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

  // Bluetooth Printer Functions
  const connectBluetooth = async () => {
    if (!navigator.bluetooth) {
      alert('Bluetooth is not supported in this browser. Please use Chrome or Edge.')
      return null
    }

    try {
      setPrinting(true)

      console.log('Requesting Bluetooth device...')
      const device = await navigator.bluetooth.requestDevice({
        // First try with specific services
        filters: [
          { services: ['000018f0-0000-1000-8000-00805f9b34fb'] },
          { services: ['0000ffe0-0000-1000-8000-00805f9b34fb'] },
          { services: ['0000ff00-0000-1000-8000-00805f9b34fb'] },
          // Generic printer service UUID
          { services: ['00001823-0000-1000-8000-00805f9b34fb'] }
        ],
        // If no printer found, fall back to name-based filtering
        acceptAllDevices: false,
        optionalServices: [
          '000018f0-0000-1000-8000-00805f9b34fb',
          '0000ffe0-0000-1000-8000-00805f9b34fb',
          '0000ff00-0000-1000-8000-00805f9b34fb',
          '00001823-0000-1000-8000-00805f9b34fb'
        ]
      })
      
      // If the above fails, try again with name-based filtering
      .catch(async error => {
        console.log('Service-based discovery failed, trying name-based discovery:', error)
        return navigator.bluetooth.requestDevice({
          filters: [
            { namePrefix: 'RPP' },
            { namePrefix: 'Printer' },
            { namePrefix: 'POS' },
            { namePrefix: 'BT' }
          ],
          optionalServices: [
            '000018f0-0000-1000-8000-00805f9b34fb',
            '0000ffe0-0000-1000-8000-00805f9b34fb',
            '0000ff00-0000-1000-8000-00805f9b34fb',
            '00001823-0000-1000-8000-00805f9b34fb'
          ]
        })
      })

      // Add disconnect and retry logic
      let retries = 0
      const maxRetries = 3

      const handleDisconnect = async () => {
        console.log('Bluetooth device disconnected')
        setBluetoothConnection({
          device: null,
          characteristic: null,
          connected: false
        })
        setBluetoothConnected(false)

        if (retries < maxRetries) {
          retries++
          console.log(`Attempting to reconnect... (Attempt ${retries}/${maxRetries})`)
          try {
            await device.gatt.connect()
          } catch (error) {
            console.error('Reconnection failed:', error)
          }
        }
      }

      device.addEventListener('gattserverdisconnected', handleDisconnect)

      console.log('Connecting to GATT server...')
      let server
      try {
        server = await device.gatt.connect()
      } catch (error) {
        if (error.message.includes('GATT operation failed')) {
          console.log('GATT operation failed, retrying with delay...')
          await new Promise(resolve => setTimeout(resolve, 1000))
          server = await device.gatt.connect()
        } else {
          throw error
        }
      }

      console.log('Getting primary services...')
      const services = await server.getPrimaryServices()

      let foundChar = null
      for (const service of services) {
        try {
          const characteristics = await service.getCharacteristics()
          for (const c of characteristics) {
            if (c.properties && (c.properties.write || c.properties.writeWithoutResponse)) {
              foundChar = c
              break
            }
          }
          if (foundChar) break
        } catch (err) {
          console.warn('Could not read characteristics for service', service.uuid, err)
        }
      }

      if (!foundChar) {
        try { server.disconnect?.() } catch (e) { /* ignore */ }
        setPrinting(false)
        alert('Connected to printer but no writable characteristic found. Make sure your RPD-588 supports BLE mode.')
        return null
      }

      const connection = {
        device,
        characteristic: foundChar,
        connected: true
      }

      setBluetoothConnection(connection)
      setBluetoothConnected(true)
      setPrinting(false)

      console.log('Bluetooth printer connected', device.name || device.id, foundChar.uuid)
      return connection
    } catch (error) {
      console.error('Bluetooth connection failed:', error)
      setPrinting(false)
      setBluetoothConnected(false)
      let errorMessage = 'Bluetooth connection failed: '
      
      if (error?.name === 'NotFoundError') {
        errorMessage += 'No compatible printer found. Please make sure:\n\n' +
          '1. The printer is turned ON\n' +
          '2. Bluetooth is enabled on your device\n' +
          '3. The printer is in Bluetooth pairing mode\n' +
          '4. You are using Chrome or Edge browser'
      } else if (error?.name === 'SecurityError') {
        errorMessage += 'Permission denied. Please allow Bluetooth access when prompted.'
      } else if (error?.message?.includes('User cancelled')) {
        errorMessage += 'Selection cancelled. Please select your printer when prompted.'
      } else if (error?.message?.includes('GATT')) {
        errorMessage += 'Connection error. Please try:\n\n' +
          '1. Turn the printer OFF and ON\n' +
          '2. Ensure printer is in range (within 10m/30ft)\n' +
          '3. Try connecting again'
      } else {
        errorMessage += error?.message || error
      }

      alert(errorMessage)
      return null
    }
  }

  const disconnectBluetooth = async () => {
    if (bluetoothConnection.device && bluetoothConnection.device.gatt.connected) {
      try {
        await bluetoothConnection.device.gatt.disconnect()
        console.log('Bluetooth disconnected')
      } catch (error) {
        console.error('Error disconnecting:', error)
      }
    }

    setBluetoothConnection({
      device: null,
      characteristic: null,
      connected: false
    })
    setBluetoothConnected(false)
    alert('Bluetooth printer disconnected')
  }

  const sendToPrinter = async (data) => {
    let connection = bluetoothConnection
    let retryCount = 0
    const maxRetries = 3

    // Helper function to split data into chunks
    const chunkData = (data, size) => {
      const chunks = []
      for (let i = 0; i < data.length; i += size) {
        chunks.push(data.slice(i, i + size))
      }
      return chunks
    }

    // Helper function to send command with retry logic
    const sendCommandWithRetry = async (characteristic, command) => {
      let lastError
      for (let retry = 0; retry < 3; retry++) {
        try {
          if (characteristic.properties.writeWithoutResponse) {
            await characteristic.writeValueWithoutResponse(command)
          } else {
            await characteristic.writeValue(command)
          }
          return true
        } catch (error) {
          console.log(`Command send attempt ${retry + 1} failed:`, error)
          lastError = error
          await new Promise(resolve => setTimeout(resolve, 100 * (retry + 1)))
        }
      }
      throw lastError
    }

    while (retryCount < maxRetries) {
      try {
        if (!connection?.connected || !connection?.device?.gatt?.connected) {
          console.log('Reconnecting to printer...')
          connection = await connectBluetooth()
        }

        if (!connection?.characteristic) {
          throw new Error('Printer not connected')
        }

        const encoder = new TextEncoder()
        const commands = []

        // Initialize printer with redundant commands for reliability
        commands.push(new Uint8Array([0x1B, 0x40])) // Initialize printer
        await new Promise(resolve => setTimeout(resolve, 100))
        commands.push(new Uint8Array([0x1B, 0x61, 0x01])) // Center align
        await new Promise(resolve => setTimeout(resolve, 100))

        // Split text data into smaller chunks (max 20 bytes per write)
        const textData = encoder.encode(data)
        const chunks = chunkData(textData, 20)
        for (const chunk of chunks) {
          commands.push(chunk)
        }

        // Add line feeds and cut command
        commands.push(new Uint8Array([0x0A, 0x0A])) // Line feeds
        commands.push(new Uint8Array([0x1D, 0x56, 0x00])) // Cut paper

        // Send all commands with delay between each
        for (const command of commands) {
          await sendCommandWithRetry(connection.characteristic, command)
          await new Promise(resolve => setTimeout(resolve, 100))
        }

        return // Success - exit the function
      } catch (error) {
        console.error(`Print attempt ${retryCount + 1} failed:`, error)
        retryCount++
        if (retryCount < maxRetries) {
          console.log(`Retrying print... (${retryCount}/${maxRetries})`)
          await new Promise(resolve => setTimeout(resolve, 1000))
          // Try to disconnect and reconnect
          try {
            await connection?.device?.gatt?.disconnect()
          } catch (e) {
            console.warn('Error during disconnect:', e)
          }
          connection = null
          continue
        }
        throw error
      }
    }
  }

  const generateReceiptContent = () => {
    const restaurantName = "HEVAN PLACE HOTEL"
    const currentTime = new Date().toLocaleString()

    let content = `\x1B\x21\x00` // Reset formatting
    content += `\x1B\x61\x01` // Center align
    
    // Simple Header
    content += `\x1B\x21\x30` // Double height and width
    content += `TABLE ${selectedTable?.number}\n\n`
    content += `\x1B\x21\x00` // Reset formatting
    content += `${currentTime}\n`
    content += `---------------\n\n`
    
    // Items - Just names and quantities
    content += `\x1B\x21\x00` // Normal size
    content += `\x1B\x61\x00` // Left align
    
    selectedItems.forEach(item => {
      content += `${item.quantity}x ${item.name}\n`
    })
    
    content += `\n---------------\n`
    
    // Notes if any
    if (customerNotes) {
      content += `\nNotes: ${customerNotes}\n`
    }
    
    // Add some line feeds at the end for paper cutting
    content += `\n\n\n`
    return content
  }

  const printReceipt = async () => {
    if (!selectedTable || selectedItems.length === 0) {
      alert('Please select a table and add items to print receipt')
      return
    }

    try {
      setPrinting(true)
      
      // First ensure we have a valid printer connection
      if (!bluetoothConnected) {
        const connection = await connectBluetooth()
        if (!connection) {
          throw new Error('Could not establish printer connection')
        }
      }

      // Generate and send receipt in chunks with retry logic
      console.log('Generating receipt content...')
      const receiptContent = generateReceiptContent()
      
      console.log('Sending to printer...')
      await sendToPrinter(receiptContent)
      
      console.log('Print completed successfully')
      setShowPrintReceiptModal(false)
      alert('Receipt printed successfully!')
    } catch (error) {
      console.error('Printing failed:', error)
      
      let errorMessage = 'Printing failed: '
      if (error.message.includes('GATT')) {
        errorMessage += '\n\nPrinter communication error. Please try:\n' +
          '1. Turn printer OFF and ON\n' +
          '2. Reconnect to printer\n' +
          '3. Make sure printer is nearby\n' +
          '4. Try printing again'
      } else if (error.message.includes('not connected')) {
        errorMessage += '\n\nPrinter is not connected. Please connect to printer first.'
      } else {
        errorMessage += '\n\n' + error.message
      }
      
      alert(errorMessage)
    } finally {
      setPrinting(false)
    }
  }

  // Rest of your existing functions remain the same...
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

  const getAllOrderedItems = (tableNumber) => {
    const orders = getTableOrders(tableNumber)
    const allItems = []
    
    orders.forEach(order => {
      order.items.forEach(item => {
        allItems.push({
          ...item,
          orderNumber: order.orderNumber,
          orderTime: order.createdAt
        })
      })
    })
    
    return allItems
  }

  const handleTableSelect = (tableNumber) => {
    const table = { id: `table-${tableNumber}`, number: tableNumber }
    setSelectedTable(table)
    setCurrentStep('addItems')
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
      // Get all orders for the table
      const tableOrders = Object.entries(activeOrders)
        .filter(([orderId, order]) => order.tableId === selectedTable.id && order.status === 'active')

      // Calculate final bill
      const finalBill = {
        tableId: selectedTable.id,
        tableNumber: selectedTable.number,
        orders: tableOrders.map(([orderId, order]) => ({
          orderId,
          orderNumber: order.orderNumber,
          items: order.items,
          total: order.total,
          createdAt: order.createdAt
        })),
        finalTotal: tableOrders.reduce((sum, [_, order]) => sum + order.total, 0),
        completedAt: new Date().toISOString(),
        billNumber: Math.floor(10000 + Math.random() * 90000)
      }

      // Save final bill to Firebase (so Billing page can load it later)
      const billsRef = ref(database, 'bills')
      const newBillRef = await push(billsRef, finalBill)
      const billId = newBillRef.key

      // Mark orders as closed (so they don't show as active)
      for (const [orderId] of tableOrders) {
        const orderRef = ref(database, `orders/${orderId}`)
        await update(orderRef, {
          status: 'closed',
          closedAt: new Date().toISOString(),
        })
      }

      // Update table: free it and attach bill reference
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

  const getActiveOrdersCount = (tableNumber) => {
    return getTableOrders(tableNumber).length
  }

  const getTotalTableAmount = (tableNumber) => {
    const orders = getTableOrders(tableNumber)
    return orders.reduce((sum, order) => sum + order.total, 0)
  }

  // Add Print Receipt Button to Order Summary Modal
  const renderOrderSummaryModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn">
      <div className="bg-white w-full sm:max-w-2xl sm:rounded-3xl rounded-t-3xl max-h-[90vh] flex flex-col animate-slideUp">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b-2 border-gray-100">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center space-x-2">
            <ShoppingCart className="text-emerald-600" />
            <span>New Order - Table {selectedTable.number}</span>
          </h3>
          <button
            onClick={() => setShowOrderSummary(false)}
            className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Order Items */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {selectedItems.map(item => (
            <div key={item.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border-2 border-gray-100">
              <div className="flex items-center space-x-3 flex-1">
                <span className="text-2xl">{item.emoji}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-gray-800 truncate">{item.name}</h4>
                  <p className="text-sm text-gray-600">₹{item.price} × {item.quantity}</p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <span className="font-bold text-emerald-600 text-lg">₹{item.price * item.quantity}</span>
                <button
                  onClick={() => removeFromOrder(item.id)}
                  className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center hover:bg-red-200 transition-colors"
                >
                  <Trash2 size={16} className="text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Notes and Total */}
        <div className="p-6 border-t-2 border-gray-100 space-y-4">
          <textarea
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            placeholder="💬 Add special instructions or notes..."
            className="w-full p-4 border-2 border-gray-200 rounded-xl resize-none focus:outline-none focus:border-emerald-500 transition-colors"
            rows="2"
          />

          <div className="flex justify-between items-center text-2xl font-bold">
            <span className="text-gray-800">Total:</span>
            <span className="text-emerald-600">₹{totalAmount}</span>
          </div>

          {/* Action Buttons - Added Print Receipt Button */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={clearCurrentOrder}
              className="py-3 bg-gray-200 text-gray-800 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
            >
              Clear All
            </button>
            
            <button
              onClick={() => setShowPrintReceiptModal(true)}
              className="py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-all shadow-lg flex items-center justify-center space-x-2"
            >
              <Printer size={18} />
              <span>Print Receipt</span>
            </button>
            
            <button
              onClick={submitOrder}
              disabled={loading}
              className="py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl font-semibold hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-lg flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send size={18} />
                  <span>Send to Kitchen</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  // Print Receipt Modal
  const renderPrintReceiptModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn">
      <div className="bg-white w-full sm:max-w-md sm:rounded-3xl rounded-t-3xl max-h-[90vh] flex flex-col animate-slideUp">
        <div className="flex items-center justify-between p-6 border-b-2 border-gray-100">
          <h3 className="text-2xl font-bold text-gray-800 flex items-center space-x-2">
            <Printer className="text-blue-500" />
            <span>Print Order Receipt</span>
          </h3>
          <button
            onClick={() => setShowPrintReceiptModal(false)}
            className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <h4 className="font-semibold text-gray-800 mb-2">Order Summary</h4>
            <p className="text-sm text-gray-600">Table: {selectedTable?.number}</p>
            <p className="text-sm text-gray-600">Items: {totalItems}</p>
            <p className="text-sm text-gray-600">Total: ₹{totalAmount}</p>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> Make sure your RPD-588 thermal printer is turned on and in Bluetooth mode.
            </p>
          </div>

          {/* Bluetooth Status */}
          <div className="flex items-center justify-between p-3 bg-gray-100 rounded-lg">
            <span className="text-sm text-gray-700">Printer Status:</span>
            <span className={`text-sm font-semibold ${bluetoothConnected ? 'text-green-600' : 'text-red-600'}`}>
              {bluetoothConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          <div className="flex space-x-3">
            {!bluetoothConnected && (
              <button
                onClick={connectBluetooth}
                disabled={printing}
                className="flex-1 py-3 bg-blue-500 text-white rounded-xl font-semibold hover:bg-blue-600 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {printing ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Printer size={18} />
                    <span>Connect Printer</span>
                  </>
                )}
              </button>
            )}
            
            <button
              onClick={printReceipt}
              disabled={!bluetoothConnected || printing}
              className="flex-1 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {printing ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Printer size={18} />
                  <span>Print Receipt</span>
                </>
              )}
            </button>
          </div>

          {bluetoothConnected && (
            <button
              onClick={disconnectBluetooth}
              className="w-full py-2 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-colors text-sm"
            >
              Disconnect Printer
            </button>
          )}
        </div>
      </div>
    </div>
  )

  // Rest of your existing render functions remain the same...
  const renderTableSelection = () => (
    <div className="animate-fadeIn">
      <div className="text-center mb-6 px-4">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800 mb-2">Select a Table</h2>
        <p className="text-gray-600">Tap on a table to start taking orders</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4 px-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(tableNum => {
          const status = getTableStatus(tableNum)
          const isOccupied = status === 'occupied'
          const activeOrdersCount = getActiveOrdersCount(tableNum)
          const totalTableAmount = getTotalTableAmount(tableNum)
          
          return (
            <button
              key={tableNum}
              onClick={() => handleTableSelect(tableNum)}
              className={`group relative p-6 md:p-8 rounded-2xl border-2 transition-all duration-300 transform hover:scale-105 active:scale-95 ${
                isOccupied 
                  ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-300 hover:border-red-400 hover:shadow-lg hover:shadow-red-200' 
                  : 'bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-300 hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-200'
              }`}
            >
              <div className="text-center">
                <div className="text-4xl mb-2">🪑</div>
                <div className="text-xl md:text-2xl font-bold text-gray-800 mb-2">
                  Table {tableNum}
                </div>
                <div className={`inline-flex items-center justify-center text-xs md:text-sm font-bold px-3 py-1.5 rounded-full ${
                  isOccupied ? 'bg-red-500 text-white' : 'bg-emerald-500 text-white'
                }`}>
                  {isOccupied ? '🔴 Occupied' : '🟢 Available'}
                </div>

                {isOccupied && (
                  <div className="mt-3 space-y-1">
                    <div className="text-xs text-gray-600">
                      {activeOrdersCount} order{activeOrdersCount > 1 ? 's' : ''}
                    </div>
                    <div className="text-xs font-semibold text-yellow-600">
                      ₹{totalTableAmount}
                    </div>
                  </div>
                )}
              </div>

              {activeOrdersCount > 0 && (
                <div className="absolute -top-2 -right-2 bg-yellow-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold animate-pulse">
                  {activeOrdersCount}
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )

  const renderOrderTaking = () => (
    <div className="animate-fadeIn">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-white shadow-md rounded-b-2xl mb-4">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={() => {
                setCurrentStep('selectTable')
                clearCurrentOrder()
              }}
              className="flex items-center space-x-2 text-emerald-600 hover:text-emerald-700 font-semibold transition-colors"
            >
              <ArrowLeft size={20} />
              <span className="hidden sm:inline">Back</span>
            </button>
            
            <div className="text-center">
              <h2 className="text-xl md:text-2xl font-bold text-gray-800">
                🪑 Table {selectedTable.number}
              </h2>
              <p className="text-sm text-gray-600">
                {getActiveOrdersCount(selectedTable.number) > 0 
                  ? `${getActiveOrdersCount(selectedTable.number)} active order${getActiveOrdersCount(selectedTable.number) > 1 ? 's' : ''} - ₹${getTotalTableAmount(selectedTable.number)}`
                  : 'Taking Order'
                }
              </p>
            </div>

            <div className="flex items-center space-x-2">
              {getActiveOrdersCount(selectedTable.number) > 0 && (
                <button
                  onClick={() => setShowCompleteOrderModal(true)}
                  className="flex items-center space-x-2 bg-green-500 text-white px-3 md:px-4 py-2 rounded-xl font-semibold hover:bg-green-600 transition-colors"
                >
                  <Receipt size={18} />
                  <span className="hidden sm:inline">Bill</span>
                </button>
              )}
              
              <button
                onClick={() => setShowOrderSummary(true)}
                className="relative flex items-center space-x-2 bg-emerald-500 text-white px-3 md:px-4 py-2 rounded-xl font-semibold hover:bg-emerald-600 transition-colors"
                disabled={selectedItems.length === 0}
              >
                <ShoppingCart size={20} />
                <span className="hidden sm:inline">{totalItems}</span>
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold animate-bounce">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search dishes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex space-x-2 px-4 pb-4 overflow-x-auto scrollbar-hide">
          {Object.keys(searchTerm ? filteredMenuItems : menuItems).map(category => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-4 py-2 rounded-full font-semibold capitalize whitespace-nowrap transition-all duration-300 ${
                activeCategory === category
                  ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-lg scale-105'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {category.replace(/([A-Z])/g, ' $1').trim()}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items */}
      <div className="px-4 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(searchTerm ? filteredMenuItems[activeCategory] : menuItems[activeCategory])?.map(item => {
            const inCart = selectedItems.find(i => i.id === item.id)
            
            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden border-2 border-gray-100 hover:border-emerald-300 transform hover:scale-102"
              >
                <div className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-3xl">{item.emoji}</span>
                        {item.popular && (
                          <span className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white text-xs px-2 py-1 rounded-full font-bold flex items-center space-x-1">
                            <TrendingUp size={12} />
                            <span>Popular</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-lg text-gray-800 mb-1">{item.name}</h3>
                      <div className="flex items-center text-sm text-gray-600 space-x-1">
                        <Clock size={14} />
                        <span>{item.preparationTime} mins</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-emerald-600 font-bold text-xl">₹{item.price}</div>
                    </div>
                  </div>

                  {inCart ? (
                    <div className="flex items-center justify-between bg-emerald-50 rounded-xl p-2">
                      <button
                        onClick={() => updateQuantity(item.id, inCart.quantity - 1)}
                        className="w-10 h-10 bg-white rounded-full flex items-center justify-center hover:bg-gray-100 transition-colors shadow-md"
                      >
                        <Minus size={18} className="text-emerald-600" />
                      </button>
                      <span className="font-bold text-lg text-emerald-600 px-4">{inCart.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, inCart.quantity + 1)}
                        className="w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center hover:bg-emerald-600 transition-colors shadow-md"
                      >
                        <Plus size={18} className="text-white" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToOrder(item)}
                      className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-3 rounded-xl font-semibold hover:from-emerald-600 hover:to-emerald-700 transition-all duration-300 flex items-center justify-center space-x-2 shadow-md hover:shadow-lg"
                    >
                      <Plus size={18} />
                      <span>Add to Order</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {searchTerm && Object.keys(filteredMenuItems).length === 0 && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">🔍</div>
            <p className="text-xl text-gray-600">No dishes found</p>
            <p className="text-gray-500">Try searching for something else</p>
          </div>
        )}
      </div>

      {/* Floating Order Button */}
      {selectedItems.length > 0 && !showOrderSummary && (
        <div className="fixed bottom-4 left-4 right-4 z-30 animate-slideUp">
          <button
            onClick={() => setShowOrderSummary(true)}
            className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white py-4 rounded-2xl font-bold text-lg shadow-2xl hover:shadow-emerald-300 transition-all duration-300 flex items-center justify-between px-6"
          >
            <div className="flex items-center space-x-3">
              <ShoppingCart size={24} />
              <span>{totalItems} Items</span>
            </div>
            <div className="flex items-center space-x-3">
              <span>₹{totalAmount}</span>
              <span className="bg-white text-emerald-600 px-3 py-1 rounded-full font-bold">Review →</span>
            </div>
          </button>
        </div>
      )}

      {/* Order Summary Modal */}
      {showOrderSummary && renderOrderSummaryModal()}

      {/* Print Receipt Modal */}
      {showPrintReceiptModal && renderPrintReceiptModal()}

      {/* Complete Order Modal */}
      {showCompleteOrderModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn">
          <div className="bg-white w-full sm:max-w-4xl sm:rounded-3xl rounded-t-3xl max-h-[90vh] flex flex-col animate-slideUp">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b-2 border-gray-100">
              <h3 className="text-2xl font-bold text-gray-800 flex items-center space-x-2">
                <Receipt className="text-green-600" />
                <span>Complete Order - Table {selectedTable.number}</span>
              </h3>
              <button
                onClick={() => setShowCompleteOrderModal(false)}
                className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Ordered Items List - Shows ALL active orders */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-6">
                <h4 className="text-lg font-semibold text-gray-800 mb-4">All Active Orders</h4>
                <div className="space-y-4">
                  {getTableOrders(selectedTable.number).map((order) => (
                    <div key={order.id} className="border-2 border-gray-200 rounded-xl p-4 bg-gray-50">
                      <div className="flex justify-between items-center mb-3">
                        <h5 className="font-semibold text-gray-800">Order #{order.orderNumber}</h5>
                        <span className="text-sm text-gray-600">
                          {new Date(order.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {order.items.map((item, index) => (
                          <div key={`${order.id}-${item.id}-${index}`} className="flex items-center justify-between p-2 bg-white rounded-lg">
                            <div className="flex items-center space-x-3 flex-1">
                              <span className="text-xl">{item.emoji}</span>
                              <div className="flex-1 min-w-0">
                                <h6 className="font-medium text-gray-800">{item.name}</h6>
                                <p className="text-xs text-gray-600">₹{item.price} × {item.quantity}</p>
                              </div>
                            </div>
                            <span className="font-bold text-emerald-600">₹{item.price * item.quantity}</span>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-between items-center mt-3 pt-2 border-t border-gray-200">
                        <span className="text-sm text-gray-600">Order Total:</span>
                        <span className="font-bold text-yellow-600">₹{order.total}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Summary */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 border-2 border-green-200">
                <div className="flex justify-between items-center text-2xl font-bold mb-2">
                  <span className="text-gray-800">Final Total:</span>
                  <span className="text-green-600">₹{getTotalTableAmount(selectedTable.number)}</span>
                </div>
                <p className="text-sm text-gray-600 text-center">
                  {getActiveOrdersCount(selectedTable.number)} order{getActiveOrdersCount(selectedTable.number) > 1 ? 's' : ''} • {getAllOrderedItems(selectedTable.number).length} items
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="p-6 border-t-2 border-gray-100 space-y-3">
              <button
                onClick={completeTableOrder}
                disabled={loading}
                className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl font-bold text-lg hover:from-green-600 hover:to-green-700 transition-all shadow-lg flex items-center justify-center space-x-3 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <CheckCircle size={24} />
                    <span>Generate Bill & Complete Order</span>
                  </>
                )}
              </button>
              
              <button
                onClick={() => setShowCompleteOrderModal(false)}
                className="w-full py-3 bg-gray-200 text-gray-800 rounded-xl font-semibold hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white p-6 shadow-xl">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 flex items-center space-x-3">
            <span>🧑‍🍳</span>
            <span>Captain Orders</span>
          </h1>
          <p className="text-emerald-100">Fast & Simple Order Management</p>
        </div>
      </div>

      {/* Success Toast */}
      {isOrderPlaced && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 animate-slideDown">
          <div className="bg-white rounded-2xl shadow-2xl p-6 flex items-center space-x-4 border-2 border-emerald-500">
            <CheckCircle className="text-emerald-500" size={32} />
            <div>
              <p className="font-bold text-gray-800 text-lg">Order Sent to Kitchen!</p>
              <p className="text-gray-600">Chefs have been notified</p>
            </div>
          </div>
        </div>
      )}

      {/* Bill Sent Toast */}
      {showBillSentToast && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 animate-slideDown">
          <div className="bg-white rounded-2xl shadow-2xl p-6 flex items-center space-x-4 border-2 border-emerald-500">
            <CheckCircle className="text-emerald-500" size={32} />
            <div>
              <p className="font-bold text-gray-800 text-lg">Bill sent to Billing</p>
              <p className="text-gray-600">Open the Billing page to view and print the bill.</p>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
          <div className="bg-white rounded-2xl p-6 flex items-center space-x-4">
            <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-800 font-semibold">Processing...</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6">
        {currentStep === 'selectTable' ? renderTableSelection() : renderOrderTaking()}
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        
        @keyframes slideDown {
          from { transform: translate(-50%, -100%); opacity: 0; }
          to { transform: translate(-50%, 0); opacity: 1; }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
        
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
        
        .animate-slideDown {
          animation: slideDown 0.3s ease-out;
        }
        
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        
        .hover\\:scale-102:hover {
          transform: scale(1.02);
        }
      `}</style>
    </div>
  )
}

export default Captain
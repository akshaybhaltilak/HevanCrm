// src/components/Billing.jsx
import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { ref, onValue, off, update, remove, query, orderByChild, limitToLast } from 'firebase/database'
import { database } from '../Firebase/config'
import { ArrowLeft, Printer, CheckCircle, History, Bell, MessageCircle, Download, Filter, Search, X } from 'lucide-react'

const Billing = () => {
  const [finalBill, setFinalBill] = useState(null)
  const [discount, setDiscount] = useState(0)
  const [taxRate] = useState(18) // 18% GST
  const [isPrinting, setIsPrinting] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('current') // 'current' or 'history'
  const [billHistory, setBillHistory] = useState([])
  const [showNewBillNotification, setShowNewBillNotification] = useState(false)
  const [newBillData, setNewBillData] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterTable, setFilterTable] = useState('')
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let billId = location.state?.billId
    let tablesRef = null
    let billRef = null
    let billsHistoryRef = null

    const fetchBillById = (id) => {
      if (!id) return
      billRef = ref(database, `bills/${id}`)
      onValue(billRef, (snapshot) => {
        const data = snapshot.val()
        if (data) {
          setFinalBill(data)
          setLoadedBillId(id)
          setActiveTab('current')
        }
        setLoading(false)
      })
    }

    // Fetch bill history
    const fetchBillHistory = () => {
      billsHistoryRef = query(
        ref(database, 'bills'),
        orderByChild('completedAt'),
        limitToLast(50)
      )
      
      onValue(billsHistoryRef, (snapshot) => {
        const billsData = snapshot.val()
        if (billsData) {
          const billsArray = Object.entries(billsData)
            .map(([id, bill]) => ({ id, ...bill }))
            .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt))
          setBillHistory(billsArray)
        }
      })
    }

    // Listen for new bills
    const listenForNewBills = () => {
      const newBillsRef = query(
        ref(database, 'bills'),
        orderByChild('completedAt'),
        limitToLast(1)
      )

      let initialLoad = true
      onValue(newBillsRef, (snapshot) => {
        const billsData = snapshot.val()
        if (billsData && !initialLoad) {
          const latestBill = Object.values(billsData)[0]
          setNewBillData(latestBill)
          setShowNewBillNotification(true)
          
          // Auto-hide notification after 10 seconds
          setTimeout(() => {
            setShowNewBillNotification(false)
          }, 10000)
        }
        initialLoad = false
      })
    }

    // If billId provided in navigation state, fetch it
    if (billId) {
      fetchBillById(billId)
      fetchBillHistory()
      listenForNewBills()
      return () => {
        if (billRef) off(billRef)
        if (billsHistoryRef) off(billsHistoryRef)
      }
    }

    // Otherwise, try to find a table record that has a currentBill and fetch that bill
    tablesRef = ref(database, 'tables')
    const unsubscribeTables = onValue(tablesRef, (snapshot) => {
      const tables = snapshot.val() || {}
      // Find tables that have a currentBill
      const candidates = Object.entries(tables)
        .filter(([, t]) => t && t.currentBill && t.currentBill.id)
        .map(([id, t]) => ({ tableKey: id, tableNumber: t.number || id, currentBill: t.currentBill }))

      if (candidates.length === 0) {
        setLoading(false)
        return
      }

      // pick the most recent currentBill by createdAt if available
      candidates.sort((a, b) => (b.currentBill.createdAt || 0) - (a.currentBill.createdAt || 0))
      const chosen = candidates[0]
      billId = chosen.currentBill.id
      fetchBillById(billId)
    })

    fetchBillHistory()
    listenForNewBills()

    return () => {
      if (tablesRef) off(tablesRef)
      if (billRef) off(billRef)
      if (billsHistoryRef) off(billsHistoryRef)
    }
  }, [location.state])

  // keep track of which billId we loaded so completeBilling can remove it
  const [loadedBillId, setLoadedBillId] = useState(null)

  const calculateTotals = () => {
    if (!finalBill) return { subtotal: 0, tax: 0, total: 0 }
    
    const subtotal = finalBill.finalTotal
    const tax = (subtotal * taxRate) / 100
    const total = subtotal + tax - discount

    return { subtotal, tax, total }
  }

  const sendToPrinter = async (characteristic, data) => {
    const commands = []

    // Initialize printer
    commands.push(new Uint8Array([0x1B, 0x40])) // Initialize printer
    await new Promise(resolve => setTimeout(resolve, 100))
    
    // Set printer character code table to PC437 (USA: Standard Europe)
    commands.push(new Uint8Array([0x1B, 0x74, 0x00]))
    
    // Set printer encoding mode to avoid special character issues
    commands.push(new Uint8Array([0x1C, 0x2E])) // Cancel Kanji mode
    commands.push(new Uint8Array([0x1B, 0x52, 0x00])) // Select international character set
    
    // Set print mode
    commands.push(new Uint8Array([0x1B, 0x21, 0x00])) // Normal mode
    commands.push(new Uint8Array([0x1B, 0x61, 0x01])) // Center align
    
    // Set character spacing
    commands.push(new Uint8Array([0x1B, 0x20, 0x00])) // Normal character spacing
    
    await new Promise(resolve => setTimeout(resolve, 50))

    // Convert numbers to string and ensure proper encoding
    const processedData = data.replace(/[₹]\d+(\.\d+)?/g, match => {
      const numberStr = match.replace(/[₹]/g, 'Rs.')
      return numberStr.split('').join('\x00')  // Add zero-width space between digits
    })

    // Split text data into smaller chunks (max 20 bytes)
    const encoder = new TextEncoder()
    const textData = encoder.encode(processedData)
    const chunks = Array.from({ length: Math.ceil(textData.length / 20) }, (_, i) =>
      textData.slice(i * 20, (i + 1) * 20)
    )

    // Send chunks
    for (const chunk of chunks) {
      commands.push(chunk)
    }

    // Add line feeds and cut command
    commands.push(new Uint8Array([0x0A, 0x0A])) // Line feeds
    commands.push(new Uint8Array([0x1D, 0x56, 0x00])) // Cut paper

    // Send all commands with retry logic
    for (const command of commands) {
      let retries = 0
      while (retries < 3) {
        try {
          if (characteristic.properties.writeWithoutResponse) {
            await characteristic.writeValueWithoutResponse(command)
          } else {
            await characteristic.writeValue(command)
          }
          await new Promise(resolve => setTimeout(resolve, 50))
          break
        } catch (error) {
          console.warn(`Command failed, retry ${retries + 1}/3:`, error)
          retries++
          if (retries === 3) throw error
          await new Promise(resolve => setTimeout(resolve, 100 * retries))
        }
      }
    }
  }

  const printBill = async () => {
    if (!finalBill) return
    
    setIsPrinting(true)
    
    try {
      // For thermal printer via Bluetooth
      if (navigator.bluetooth) {
        console.log('Requesting Bluetooth printer...')
        const device = await navigator.bluetooth.requestDevice({
          filters: [
            { services: ['000018f0-0000-1000-8000-00805f9b34fb'] },
            { services: ['0000ffe0-0000-1000-8000-00805f9b34fb'] },
            { services: ['0000ff00-0000-1000-8000-00805f9b34fb'] },
            // Common printer names
            { namePrefix: 'RPP' },
            { namePrefix: 'Printer' },
            { namePrefix: 'POS' }
          ],
          optionalServices: [
            '000018f0-0000-1000-8000-00805f9b34fb',
            '0000ffe0-0000-1000-8000-00805f9b34fb',
            '0000ff00-0000-1000-8000-00805f9b34fb'
          ]
        })

        console.log('Connecting to printer...')
        const server = await device.gatt.connect()
        const services = await server.getPrimaryServices()

        let foundChar = null
        for (const service of services) {
          try {
            const characteristics = await service.getCharacteristics()
            for (const char of characteristics) {
              if (char.properties && (char.properties.write || char.properties.writeWithoutResponse)) {
                foundChar = char
                break
              }
            }
            if (foundChar) break
          } catch (err) {
            console.warn('Could not read characteristics for service', service.uuid, err)
          }
        }

        if (!foundChar) {
          throw new Error('No writable characteristic found')
        }

        // Generate and send thermal-formatted content
        const thermalContent = generateThermalContent(finalBill, calculateTotals())
        await sendToPrinter(foundChar, thermalContent)
        
        console.log('Print completed successfully')
        alert('Bill printed successfully!')
      } else {
        // Fallback to browser print
        const printWindow = window.open('', '_blank')
        printWindow.document.write(`
          <html>
            <head>
              <title>Bill #${finalBill.billNumber}</title>
              <style>
                body { 
                  font-family: monospace; 
                  margin: 20px;
                  line-height: 1.4;
                }
                .header { text-align: center; margin-bottom: 20px; }
                .section { margin: 10px 0; }
                .total { font-weight: bold; margin-top: 10px; }
                @media print { body { margin: 0; } }
              </style>
            </head>
            <body>
              <div class="header">
                <h2>HEVAN PLACE HOTEL</h2>
                <p>Bill #: ${finalBill.billNumber}</p>
                <p>Table: ${finalBill.tableNumber}</p>
                <p>Time: ${new Date(finalBill.completedAt).toLocaleString()}</p>
              </div>
              <hr>
              ${finalBill.orders.map(order => `
                <div class="section">
                  <strong>Order #${order.orderNumber}</strong>
                  ${order.items.map(item => `
                    <div>${item.name} x${item.quantity} - ₹${item.price * item.quantity}</div>
                  `).join('')}
                </div>
              `).join('')}
              <hr>
              <div class="section">
                <div>Subtotal: ₹${calculateTotals().subtotal}</div>
                <div>Tax (${taxRate}%): ₹${calculateTotals().tax}</div>
                <div>Discount: ₹${discount}</div>
                <div class="total">TOTAL: ₹${calculateTotals().total}</div>
              </div>
              <hr>
              <div style="text-align: center; margin-top: 20px;">
                Thank You for dining with us!
              </div>
            </body>
          </html>
        `)
        printWindow.document.close()
        printWindow.print()
        printWindow.onafterprint = () => printWindow.close()
      }
    } catch (error) {
      console.error('Print error:', error)
      alert('Printing failed. Please check printer connection.')
    } finally {
      setIsPrinting(false)
    }
  }

  const generateThermalContent = (bill, totals) => {
    // Basic formatting commands
    const center = '\x1B\x61\x01' // Center alignment
    const left = '\x1B\x61\x00'   // Left alignment
    const right = '\x1B\x61\x02'  // Right alignment
    const bold = '\x1B\x45\x01'   // Bold ON
    const boldOff = '\x1B\x45\x00' // Bold OFF
    const regular = '\x1B\x21\x00' // Regular text
    const large = '\x1B\x21\x30'   // Large text (double-height, double-width)
    const feed = '\x0A'           // Line feed
    const cut = '\x1D\x56\x01'    // Paper cut
    
    // Helper function to format currency
    const formatAmount = (amount) => {
      return `Rs.${amount.toFixed(2)}`
    }

    return [
      center, large, bold,
      'HEVAN PLACE HOTEL', feed, feed,
      regular, boldOff,
      '------------------------', feed,
      left,
      `Bill #: ${bill.billNumber}`, feed,
      `Table: ${bill.tableNumber}`, feed,
      `Time: ${new Date(bill.completedAt).toLocaleString()}`, feed,
      '------------------------', feed,
      ...bill.orders.flatMap(order => [
        bold, `Order #${order.orderNumber}`, boldOff, feed,
        ...order.items.flatMap(item => [
          left,
          `${item.name.padEnd(20)} x${item.quantity}`, feed,
          right,
          formatAmount(item.price * item.quantity), feed,
          left
        ])
      ]),
      '------------------------', feed,
      left,
      'Subtotal:'.padEnd(20), right, formatAmount(totals.subtotal), feed,
      left,
      `Tax (${taxRate}%):`.padEnd(20), right, formatAmount(totals.tax), feed,
      left,
      'Discount:'.padEnd(20), right, formatAmount(discount), feed,
      left, bold,
      'TOTAL:'.padEnd(20), right, formatAmount(totals.total), feed,
      '------------------------', feed, feed,
      center,
      'Thank You for dining with us!', feed,
      'Visit Again!', feed, feed,
      cut
    ].join('')
  }

  const generateBillContent = (bill, totals) => {
    return `
HEVAN PLACE HOTEL
-----------------
Bill #: ${bill.billNumber}
Table: ${bill.tableNumber}
Time: ${new Date(bill.completedAt).toLocaleString()}
-----------------
${bill.orders.flatMap(order => 
  order.items.map(item => `
${item.name} x${item.quantity}
  ₹${item.price * item.quantity}
`)
).join('')}
-----------------
Subtotal: ₹${totals.subtotal}
Tax (${taxRate}%): ₹${totals.tax}
Discount: ₹${discount}
TOTAL: ₹${totals.total}
-----------------
Thank You for dining with us!
    `.trim()
  }

  const shareOnWhatsApp = () => {
    if (!finalBill) return

    const totals = calculateTotals()
    const billContent = generateBillContent(finalBill, totals)
    
    const whatsappText = encodeURIComponent(`*HEVAN PLACE HOTEL*\n\n${billContent}`)
    const whatsappUrl = `https://wa.me/?text=${whatsappText}`
    
    window.open(whatsappUrl, '_blank')
  }

  const downloadBill = () => {
    if (!finalBill) return

    const totals = calculateTotals()
    const billContent = generateBillContent(finalBill, totals)
    
    const blob = new Blob([billContent], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bill-${finalBill.billNumber}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const completeBilling = async () => {
    if (!finalBill) return

    try {
      // Remove the bill from Firebase
      const billId = location.state?.billId || loadedBillId
      if (billId) {
        const billRef = ref(database, `bills/${billId}`)
        await remove(billRef)
      }

      // Clear current bill reference from table
      const tableRef = ref(database, `tables/${finalBill.tableId}`)
      await update(tableRef, {
        currentBill: null
      })

      setIsCompleted(true)
      
      setTimeout(() => {
        navigate('/captain')
      }, 2000)
      
    } catch (error) {
      console.error('Error completing billing:', error)
      alert('Failed to complete billing. Please try again.')
    }
  }

  const loadBillFromHistory = (bill) => {
    setFinalBill(bill)
    setActiveTab('current')
    setDiscount(0)
  }

  const filteredBillHistory = billHistory.filter(bill => {
    const matchesSearch = bill.billNumber.toString().includes(searchTerm) ||
      bill.tableNumber.toString().includes(searchTerm)
    const matchesTable = !filterTable || bill.tableNumber.toString() === filterTable
    return matchesSearch && matchesTable
  })

  const totals = calculateTotals()

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading bill data...</p>
        </div>
      </div>
    )
  }

  if (isCompleted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-4">
            <CheckCircle className="text-green-500" size={40} />
          </div>
          <h3 className="text-2xl font-semibold text-green-800 mb-2">Billing Completed!</h3>
          <p className="text-green-600">Table {finalBill?.tableNumber} is now available</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* New Bill Notification */}
      {showNewBillNotification && newBillData && (
        <div className="fixed top-4 right-4 z-50 animate-slideInRight">
          <div className="bg-white rounded-2xl shadow-2xl p-6 border-2 border-emerald-500 max-w-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Bell className="text-emerald-500" size={20} />
                <span className="font-bold text-gray-800">New Bill Generated</span>
              </div>
              <button
                onClick={() => setShowNewBillNotification(false)}
                className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
              >
                <X size={14} />
              </button>
            </div>
            <p className="text-sm text-gray-600 mb-2">
              Table {newBillData.tableNumber} - Bill #{newBillData.billNumber}
            </p>
            <p className="text-lg font-bold text-emerald-600 mb-3">
              ₹{newBillData.finalTotal}
            </p>
            <button
              onClick={() => {
                loadBillFromHistory(newBillData)
                setShowNewBillNotification(false)
              }}
              className="w-full bg-emerald-500 text-white py-2 rounded-lg font-semibold hover:bg-emerald-600 transition-colors"
            >
              View Bill
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white p-6 shadow-xl">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/captain')}
                className="flex items-center space-x-2 text-emerald-100 hover:text-white transition-colors"
              >
                <ArrowLeft size={20} />
                <span>Back to Captain</span>
              </button>
              <div>
                <h1 className="text-3xl font-bold">Billing Management</h1>
                <p className="text-emerald-100">Print, Share & Manage Bills</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm">Total Bills: {billHistory.length}</p>
              {finalBill && (
                <p className="text-2xl font-bold">₹{totals.total}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 pt-6">
        <div className="flex space-x-1 bg-white rounded-2xl p-1 shadow-lg">
          <button
            onClick={() => setActiveTab('current')}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all duration-300 ${
              activeTab === 'current'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-gray-600 hover:text-emerald-600'
            }`}
          >
            Current Bill
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 px-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center space-x-2 ${
              activeTab === 'history'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'text-gray-600 hover:text-emerald-600'
            }`}
          >
            <History size={18} />
            <span>Bill History ({billHistory.length})</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto py-6 px-4">
        {activeTab === 'current' ? (
          finalBill ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Order Details */}
              <div className="lg:col-span-2 space-y-6">
                {/* Table Info */}
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h2 className="text-xl font-semibold text-emerald-800 mb-4">Table Information</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Table Number</p>
                      <p className="font-semibold text-lg">Table {finalBill.tableNumber}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Bill Time</p>
                      <p className="font-semibold text-lg">
                        {new Date(finalBill.completedAt).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Orders</p>
                      <p className="font-semibold text-lg">{finalBill.orders.length}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Items</p>
                      <p className="font-semibold text-lg">
                        {finalBill.orders.reduce((sum, order) => sum + order.items.length, 0)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="bg-white rounded-2xl shadow-lg p-6">
                  <h2 className="text-xl font-semibold text-emerald-800 mb-4">Order Details</h2>
                  <div className="space-y-4">
                    {finalBill.orders.map((order, orderIndex) => (
                      <div key={order.orderId} className="border-2 border-gray-100 rounded-xl p-4">
                        <div className="flex justify-between items-center mb-3">
                          <h3 className="font-semibold text-gray-800">Order #{order.orderNumber}</h3>
                          <span className="text-sm text-gray-600">
                            {new Date(order.createdAt).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {order.items.map((item, itemIndex) => (
                            <div key={`${order.orderId}-${item.id}-${itemIndex}`} 
                                 className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center space-x-3 flex-1">
                                <span className="text-xl">{item.emoji}</span>
                                <div>
                                  <h4 className="font-semibold text-gray-800">{item.name}</h4>
                                  <p className="text-sm text-gray-600">₹{item.price} × {item.quantity}</p>
                                </div>
                              </div>
                              <span className="font-bold text-emerald-600">₹{item.price * item.quantity}</span>
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-200">
                          <span className="text-sm text-gray-600">Order Total:</span>
                          <span className="font-bold text-yellow-600">₹{order.total}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Payment Summary & Actions */}
              <div className="space-y-6">
                <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-6">
                  <h2 className="text-xl font-semibold text-emerald-800 mb-4">Payment Summary</h2>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>₹{totals.subtotal}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax ({taxRate}%):</span>
                      <span>₹{totals.tax}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Discount:</span>
                      <input
                        type="number"
                        value={discount}
                        onChange={(e) => setDiscount(Number(e.target.value))}
                        className="w-24 px-2 py-1 border border-emerald-300 rounded text-right"
                        placeholder="0"
                        min="0"
                        max={totals.subtotal + totals.tax}
                      />
                    </div>
                    <div className="flex justify-between text-lg font-bold border-t pt-3">
                      <span>Total:</span>
                      <span className="text-yellow-600">₹{totals.total}</span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={printBill}
                        disabled={isPrinting}
                        className="bg-emerald-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-emerald-600 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
                      >
                        {isPrinting ? (
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <>
                            <Printer size={18} />
                            <span>Print</span>
                          </>
                        )}
                      </button>
                      
                      <button
                        onClick={shareOnWhatsApp}
                        className="bg-green-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-green-600 transition-colors flex items-center justify-center space-x-2"
                      >
                        <MessageCircle size={18} />
                        <span>WhatsApp</span>
                      </button>
                    </div>

                    <button
                      onClick={downloadBill}
                      className="w-full bg-blue-500 text-white py-3 px-4 rounded-xl font-semibold hover:bg-blue-600 transition-colors flex items-center justify-center space-x-2"
                    >
                      <Download size={18} />
                      <span>Download Bill</span>
                    </button>
                    
                    <button
                      onClick={completeBilling}
                      className="w-full bg-green-600 text-white py-3 px-4 rounded-xl font-semibold hover:bg-green-700 transition-colors flex items-center justify-center space-x-2"
                    >
                      <CheckCircle size={18} />
                      <span>Complete Billing</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <History className="text-gray-400" size={40} />
              </div>
              <h3 className="text-xl font-semibold text-gray-800 mb-2">No Current Bill</h3>
              <p className="text-gray-600">Select a bill from history or wait for a new bill</p>
            </div>
          )
        ) : (
          /* Bill History Tab */
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 space-y-4 sm:space-y-0">
              <h2 className="text-2xl font-bold text-emerald-800">Bill History</h2>
              
              <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 w-full sm:w-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search bills..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
                
                <select
                  value={filterTable}
                  onChange={(e) => setFilterTable(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                >
                  <option value="">All Tables</option>
                  {[...new Set(billHistory.map(bill => bill.tableNumber))].sort().map(table => (
                    <option key={table} value={table}>Table {table}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredBillHistory.length > 0 ? (
              <div className="space-y-4">
                {filteredBillHistory.map((bill) => (
                  <div key={bill.id} className="border-2 border-gray-100 rounded-xl p-4 hover:border-emerald-300 transition-colors">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between space-y-3 lg:space-y-0">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-2">
                          <h3 className="text-lg font-semibold text-gray-800">Bill #{bill.billNumber}</h3>
                          <span className="bg-emerald-100 text-emerald-800 px-2 py-1 rounded-full text-sm font-medium">
                            Table {bill.tableNumber}
                          </span>
                          <span className="text-sm text-gray-500">
                            {new Date(bill.completedAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Orders:</span>
                            <span className="font-semibold ml-2">{bill.orders.length}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Items:</span>
                            <span className="font-semibold ml-2">
                              {bill.orders.reduce((sum, order) => sum + order.items.length, 0)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-600">Subtotal:</span>
                            <span className="font-semibold ml-2">₹{bill.finalTotal}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Final Total:</span>
                            <span className="font-semibold ml-2 text-yellow-600">
                              ₹{bill.finalTotal + (bill.finalTotal * taxRate / 100)}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <button
                          onClick={() => loadBillFromHistory(bill)}
                          className="bg-emerald-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-emerald-600 transition-colors"
                        >
                          View
                        </button>
                        <button
                          onClick={() => {
                            setFinalBill(bill)
                            setActiveTab('current')
                            shareOnWhatsApp()
                          }}
                          className="bg-green-500 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-600 transition-colors flex items-center space-x-1"
                        >
                          <MessageCircle size={16} />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
                  <Search className="text-gray-400" size={24} />
                </div>
                <h3 className="text-lg font-semibold text-gray-800 mb-2">No Bills Found</h3>
                <p className="text-gray-600">Try adjusting your search or filter criteria</p>
              </div>
            )}
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        
        .animate-slideInRight {
          animation: slideInRight 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}

export default Billing
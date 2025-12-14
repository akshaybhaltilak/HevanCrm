// src/App.jsx
import React, { useState, useEffect } from 'react'
import { ref, onValue, set, push } from 'firebase/database'
import { database } from './Firebase/config'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Dashboard from './Components/Dashboard'
import Billing from './Components/Billing'
import Kitchen from './Components/Kitchen'
import Captain from './Components/Captain'
import Sidebar from './Components/Sidebar'
import Addmenu from './Components/Addmenu'

function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [tables, setTables] = useState([])
  const [orders, setOrders] = useState([])
  const [selectedTable, setSelectedTable] = useState(null)

  useEffect(() => {
    // Listen for tables data
    const tablesRef = ref(database, 'tables')
    onValue(tablesRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const tablesArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }))
        setTables(tablesArray)
      }
    })

    // Listen for orders data
    const ordersRef = ref(database, 'orders')
    onValue(ordersRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        const ordersArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }))
        setOrders(ordersArray)
      }
    })
  }, [])

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard tables={tables} onTableSelect={setSelectedTable} />
      case 'billing':
        return <Billing tables={tables} orders={orders} selectedTable={selectedTable} />
      case 'kitchen':
        return <Kitchen orders={orders} />
      case 'captain':
        return <Captain onTableSelect={setSelectedTable} />
      case 'addmenu':
        return <Addmenu />
      default:
        return <Dashboard tables={tables} onTableSelect={setSelectedTable} />
    }
  }

  return (
    <Router>
      <div className="flex h-screen bg-gray-500">
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
        <main className="flex-1 overflow-auto p-4">
          <Routes>
            <Route path="/" element={<Dashboard tables={tables} onTableSelect={setSelectedTable} />} />
            <Route path="/dashboard" element={<Dashboard tables={tables} onTableSelect={setSelectedTable} />} />
            <Route path="/billing" element={<Billing tables={tables} orders={orders} selectedTable={selectedTable} />} />
            <Route path="/kitchen" element={<Kitchen orders={orders} />} />
            <Route path="/captain" element={<Captain onTableSelect={setSelectedTable} />} />
            <Route path="/addmenu" element={<Addmenu />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
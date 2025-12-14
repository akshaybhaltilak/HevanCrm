// src/components/TableCard.jsx
import React from 'react'

const TableCard = ({ table, onSelect }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'occupied': return 'bg-red-500'
      case 'reserved': return 'bg-yellow-500'
      case 'available': return 'bg-emerald-500'
      default: return 'bg-gray-500'
    }
  }

  const getStatusText = (status) => {
    switch (status) {
      case 'occupied': return 'Occupied'
      case 'reserved': return 'Reserved'
      case 'available': return 'Available'
      default: return 'Unknown'
    }
  }

  return (
    <div 
      onClick={() => onSelect(table)}
      className="bg-white rounded-2xl shadow-lg border border-emerald-100 overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-105 cursor-pointer"
    >
      {/* Status Bar */}
      <div className={`h-2 ${getStatusColor(table.status)}`}></div>
      
      <div className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xl font-bold text-emerald-800">Table {table.number}</h3>
            <p className="text-emerald-600 text-sm">Floor {table.floor}</p>
          </div>
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(table.status)} text-white`}>
            {getStatusText(table.status)}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">Capacity:</span>
            <span className="font-semibold">{table.capacity} Persons</span>
          </div>
          
          {table.currentOrder && (
            <div className="flex justify-between">
              <span className="text-gray-600">Order Amount:</span>
              <span className="font-semibold text-yellow-600">₹{table.currentOrder.total || 0}</span>
            </div>
          )}

          {table.reservation && (
            <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-800">
                Reserved for {table.reservation.customerName}
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex space-x-2">
          {table.status === 'available' && (
            <button className="flex-1 bg-emerald-500 text-white py-2 px-3 rounded-lg text-sm font-semibold hover:bg-emerald-600 transition-colors">
              Take Order
            </button>
          )}
          {table.status === 'occupied' && (
            <button className="flex-1 bg-yellow-500 text-white py-2 px-3 rounded-lg text-sm font-semibold hover:bg-yellow-600 transition-colors">
              View Order
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default TableCard
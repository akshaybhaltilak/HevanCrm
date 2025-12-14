// src/components/AddMenu.jsx
import React, { useState, useEffect } from 'react'
import { ref, push, onValue, off, remove, update } from 'firebase/database'
import { database } from '../Firebase/config'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Save, 
  X, 
  Clock, 
  DollarSign, 
  TrendingUp,
  Search,
  Filter,
  ChefHat
} from 'lucide-react'

const AddMenu = () => {
  const [menuItems, setMenuItems] = useState({})
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState('all')
  const [loading, setLoading] = useState(false)

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    preparationTime: '',
    category: 'starters',
    emoji: '🍽️',
    popular: false
  })

  // Categories with emojis
  const categories = [
    { id: 'starters', name: 'Starters', emoji: '🥗' },
    { id: 'mainCourse', name: 'Main Course', emoji: '🍛' },
    { id: 'desserts', name: 'Desserts', emoji: '🍰' },
    { id: 'beverages', name: 'Beverages', emoji: '🥤' }
  ]

  // Popular emojis for food items - Remove duplicates
  const popularEmojis = [
    '🍕', '🍔', '🍟', '🌭', '🍿', '🥨', '🍗', '🍖', '🍤', '🍣', 
    '🍜', '🍝', '🍛', '🍲', '🍱', '🥘', '🍙', '🍚', '🍘', '🥮', 
    '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🍮', '🎂', '🍰', '🧁', 
    '🍭', '🍬', '🍫', '🍩', '🍪', '🌮', '🌯', '🥙', '🥗', '🍳', 
    '🧆', '🥟', '🦪', '🥪', '🍠', '🍥', '🥠', '🍘', '🍙', '🍞', 
    '🥐', '🥖', '🥞', '🧇', '🦴', '🧆', '🥫', '🍝', '🍜', '🍲', 
    '🍣', '🍱', '🥟', '🦪', '🍤', '🍚', '🍙', '🍥', '🥠', '🥮', 
    '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🍮', '🎂', '🍰', '🧁', 
    '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🌰', '🥜', '🍯', '🥛', 
    '🍼', '🫖', '☕', '🍵', '🧃', '🥤', '🧋', '🍶', '🍺', '🍻', 
    '🥂', '🍷', '🥃', '🍸', '🍹', '🧉', '🍾', '🧊', '🥄', '🍴', 
    '🍽️', '🥣', '🥡', '🥢', '🧂'
  ]

  // Remove duplicates from emojis array
  const uniqueEmojis = [...new Set(popularEmojis)]

  // Fetch menu items from Firebase
  useEffect(() => {
    const menuRef = ref(database, 'menuItems')
    
    const unsubscribe = onValue(menuRef, (snapshot) => {
      const data = snapshot.val()
      if (data) {
        setMenuItems(data)
      }
    })

    return () => off(menuRef)
  }, [])

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      price: '',
      preparationTime: '',
      category: 'starters',
      emoji: '🍽️',
      popular: false
    })
    setEditingItem(null)
  }

  // Add or update menu item
  const saveMenuItem = async () => {
    if (!formData.name || !formData.price || !formData.preparationTime) {
      alert('Please fill in all required fields')
      return
    }

    setLoading(true)

    const menuItemData = {
      name: formData.name.trim(),
      price: parseInt(formData.price),
      preparationTime: parseInt(formData.preparationTime),
      category: formData.category,
      emoji: formData.emoji,
      popular: formData.popular,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    try {
      const menuRef = ref(database, 'menuItems')
      
      if (editingItem) {
        // Update existing item
        const itemRef = ref(database, `menuItems/${editingItem.id}`)
        await update(itemRef, {
          ...menuItemData,
          updatedAt: new Date().toISOString()
        })
      } else {
        // Add new item
        const newItemRef = await push(menuRef, menuItemData)
        menuItemData.id = newItemRef.key
      }

      setShowAddModal(false)
      resetForm()
      
    } catch (error) {
      console.error('Error saving menu item:', error)
      alert('Failed to save menu item. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Edit menu item
  const editMenuItem = (item) => {
    setFormData({
      name: item.name,
      price: item.price.toString(),
      preparationTime: item.preparationTime.toString(),
      category: item.category,
      emoji: item.emoji,
      popular: item.popular || false
    })
    setEditingItem(item)
    setShowAddModal(true)
  }

  // Delete menu item
  const deleteMenuItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to delete this menu item?')) {
      return
    }

    try {
      const itemRef = ref(database, `menuItems/${itemId}`)
      await remove(itemRef)
    } catch (error) {
      console.error('Error deleting menu item:', error)
      alert('Failed to delete menu item. Please try again.')
    }
  }

  // Filter and search menu items
  const filteredItems = Object.entries(menuItems)
    .map(([id, item]) => ({ id, ...item }))
    .filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = filterCategory === 'all' || item.category === filterCategory
      return matchesSearch && matchesCategory
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  // Get category stats
  const getCategoryStats = () => {
    const stats = {}
    categories.forEach(cat => {
      stats[cat.id] = 0
    })
    
    Object.values(menuItems).forEach(item => {
      if (stats[item.category] !== undefined) {
        stats[item.category]++
      }
    })
    
    return stats
  }

  const categoryStats = getCategoryStats()

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4">
      {/* Header */}
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6 border border-gray-200">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-2 rounded-xl">
                <ChefHat className="text-white" size={28} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-800">Menu Management</h1>
                <p className="text-gray-600 text-sm">Add and manage your restaurant menu items</p>
              </div>
            </div>
            
            <button
              onClick={() => {
                resetForm()
                setShowAddModal(true)
              }}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-5 py-3 rounded-xl font-semibold hover:from-purple-600 hover:to-pink-600 transition-all flex items-center gap-2"
            >
              <Plus size={20} />
              <span>Add Menu Item</span>
            </button>
          </div>
        </div>

        {/* Category Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {categories.map(category => (
            <div key={category.id} className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xl font-bold text-gray-800">{categoryStats[category.id] || 0}</p>
                  <p className="text-gray-600 text-sm">{category.name}</p>
                </div>
                <span className="text-2xl">{category.emoji}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="bg-white rounded-xl shadow-sm p-5 mb-6 border border-gray-200">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search menu items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-all"
                />
              </div>
            </div>

            {/* Category Filter */}
            <div className="w-full md:w-48">
              <div className="relative">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-colors appearance-none bg-white"
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredItems.map(item => (
            <div 
              key={item.id} 
              className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-all duration-200"
            >
              {/* Item Header */}
              <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{item.emoji}</span>
                    <div>
                      <h3 className="font-bold text-gray-800">{item.name}</h3>
                      <p className="text-xs text-gray-600 capitalize">
                        {categories.find(cat => cat.id === item.category)?.name}
                      </p>
                    </div>
                  </div>
                  {item.popular && (
                    <span className="bg-gradient-to-r from-yellow-400 to-orange-400 text-white text-xs px-2 py-1 rounded-full font-bold flex items-center gap-1">
                      <TrendingUp size={10} />
                      <span>Popular</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Item Details */}
              <div className="p-4">
                <div className="space-y-3 mb-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-600">
                      <DollarSign size={14} />
                      <span className="text-sm">Price</span>
                    </div>
                    <span className="font-bold text-purple-600">₹{item.price}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Clock size={14} />
                      <span className="text-sm">Prep Time</span>
                    </div>
                    <span className="font-semibold text-gray-800">{item.preparationTime} mins</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => editMenuItem(item)}
                    className="flex-1 bg-blue-500 text-white py-2 px-3 rounded-lg font-medium hover:bg-blue-600 transition-colors flex items-center justify-center gap-1 text-sm"
                  >
                    <Edit size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => deleteMenuItem(item.id)}
                    className="flex-1 bg-red-500 text-white py-2 px-3 rounded-lg font-medium hover:bg-red-600 transition-colors flex items-center justify-center gap-1 text-sm"
                  >
                    <Trash2 size={14} />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredItems.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="w-16 h-16 mx-auto bg-gradient-to-r from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-4">
              <ChefHat className="text-gray-400" size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">
              {searchTerm || filterCategory !== 'all' ? 'No matching items' : 'No menu items yet'}
            </h3>
            <p className="text-gray-600 text-sm mb-6 max-w-md mx-auto">
              {searchTerm || filterCategory !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'Get started by adding your first menu item'
              }
            </p>
            <button
              onClick={() => {
                resetForm()
                setShowAddModal(true)
              }}
              className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-lg font-semibold hover:from-purple-600 hover:to-pink-600 transition-all"
            >
              Add First Menu Item
            </button>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <ChefHat className="text-purple-500" size={20} />
                <span>{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</span>
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false)
                  resetForm()
                }}
                className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4">
              {/* Item Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Item Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter item name..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-colors"
                />
              </div>

              {/* Price and Prep Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="Enter price..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">
                    Preparation Time (mins) *
                  </label>
                  <input
                    type="number"
                    name="preparationTime"
                    value={formData.preparationTime}
                    onChange={handleInputChange}
                    placeholder="Enter prep time..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-colors"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Category *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-colors"
                >
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.emoji} {category.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Emoji Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  Select Emoji
                </label>
                <div className="grid grid-cols-8 gap-2 max-h-32 overflow-y-auto p-3 border border-gray-300 rounded-lg">
                  {uniqueEmojis.slice(0, 48).map((emoji, index) => (
                    <button
                      key={`${emoji}-${index}`} 
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, emoji }))}
                      className={`w-8 h-8 text-lg rounded-lg hover:bg-gray-100 transition-colors flex items-center justify-center ${
                        formData.emoji === emoji ? 'bg-purple-100 border border-purple-500' : 'bg-gray-50'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <div className="mt-3">
                  <input
                    type="text"
                    name="emoji"
                    value={formData.emoji}
                    onChange={handleInputChange}
                    placeholder="Or type emoji..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition-colors"
                    maxLength="2"
                  />
                </div>
              </div>

              {/* Popular Toggle */}
              <div className="flex items-center gap-3 pt-2">
                <input
                  type="checkbox"
                  name="popular"
                  id="popular"
                  checked={formData.popular}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-purple-500 rounded focus:ring-purple-500"
                />
                <label htmlFor="popular" className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <TrendingUp size={14} />
                  <span>Mark as Popular Item</span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-6 border-t border-gray-200">
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowAddModal(false)
                    resetForm()
                  }}
                  className="flex-1 py-3 bg-gray-100 text-gray-800 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={saveMenuItem}
                  disabled={loading}
                  className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save size={16} />
                      <span>{editingItem ? 'Update Item' : 'Add Item'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AddMenu
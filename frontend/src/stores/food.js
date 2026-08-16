import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import axios from 'axios'

const API_BASE = '/fridge/api'

export const useFoodStore = defineStore('food', () => {
  const foods = ref([])
  const categories = ref([])
  const stats = ref(null)
  const loading = ref(false)
  const error = ref(null)

  // 计算即将过期的食材
  const expiringFoods = computed(() => {
    return foods.value.filter(f => {
      if (!f.expiry_date) return false
      const daysUntilExpiry = Math.ceil((new Date(f.expiry_date) - new Date()) / (1000 * 60 * 60 * 24))
      return daysUntilExpiry <= 3 && daysUntilExpiry >= 0
    })
  })

  // 已过期的食材
  const expiredFoods = computed(() => {
    return foods.value.filter(f => {
      if (!f.expiry_date) return false
      return new Date(f.expiry_date) < new Date()
    })
  })

  // 获取所有食材
  async function fetchFoods() {
    loading.value = true
    error.value = null
    try {
      const res = await axios.get(`${API_BASE}/foods`)
      foods.value = res.data.data || []
    } catch (e) {
      error.value = e.message
      console.error('获取食材列表失败:', e)
    } finally {
      loading.value = false
    }
  }

  // 获取分类
  async function fetchCategories() {
    try {
      const res = await axios.get(`${API_BASE}/categories`)
      categories.value = res.data.data || []
    } catch (e) {
      console.error('获取分类失败:', e)
    }
  }

  // 添加食材
  async function addFood(foodData) {
    try {
      const res = await axios.post(`${API_BASE}/foods`, foodData)
      await fetchFoods()
      return res.data
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  // 减少食材数量
  async function consumeFood(foodId, quantity, reason) {
    try {
      const res = await axios.post(`${API_BASE}/foods/${foodId}/consume`, { quantity, reason })
      await fetchFoods()
      return res.data
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  // 删除食材
  async function deleteFood(foodId) {
    try {
      await axios.delete(`${API_BASE}/foods/${foodId}`)
      await fetchFoods()
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  // 获取统计
  async function fetchStats() {
    try {
      const res = await axios.get(`${API_BASE}/foods/stats/overview`)
      stats.value = res.data.data
    } catch (e) {
      console.error('获取统计失败:', e)
    }
  }

  // AI识别食材
  async function recognizeFood(imageFile) {
    const formData = new FormData()
    formData.append('image', imageFile)
    try {
      const res = await axios.post(`${API_BASE}/ai/recognize`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      return res.data
    } catch (e) {
      error.value = e.message
      throw e
    }
  }

  return {
    foods,
    categories,
    stats,
    loading,
    error,
    expiringFoods,
    expiredFoods,
    fetchFoods,
    fetchCategories,
    addFood,
    consumeFood,
    deleteFood,
    fetchStats,
    recognizeFood
  }
})

<template>
  <div class="home-view">
    <!-- 统计卡片 -->
    <div class="stats-card">
      <div class="stat-item">
        <span class="stat-number">{{ store.foods.length }}</span>
        <span class="stat-label">食材总数</span>
      </div>
      <div class="stat-item warning">
        <span class="stat-number">{{ store.expiringFoods.length }}</span>
        <span class="stat-label">即将过期</span>
      </div>
      <div class="stat-item danger">
        <span class="stat-number">{{ store.expiredFoods.length }}</span>
        <span class="stat-label">已过期</span>
      </div>
    </div>

    <!-- 即将过期警告 -->
    <div v-if="store.expiringFoods.length > 0" class="warning-section">
      <h2>⚠️ 即将过期</h2>
      <div class="food-list">
        <div v-for="food in store.expiringFoods" :key="'expiring-' + food.id" class="food-card warning">
          <div class="food-info">
            <span class="food-icon">{{ getCategoryIcon(food.category_id) }}</span>
            <div class="food-details">
              <h3>{{ food.name }}</h3>
              <p class="expiry-info">还剩 {{ getDaysUntilExpiry(food.expiry_date) }} 天</p>
            </div>
          </div>
          <div class="food-actions">
            <span class="quantity">{{ food.quantity }} {{ food.unit }}</span>
            <button @click="consumeFood(food)" class="btn-consume">使用</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 已过期警告 -->
    <div v-if="store.expiredFoods.length > 0" class="expired-section">
      <h2>❌ 已过期</h2>
      <div class="food-list">
        <div v-for="food in store.expiredFoods" :key="'expired-' + food.id" class="food-card expired">
          <div class="food-info">
            <span class="food-icon">{{ getCategoryIcon(food.category_id) }}</span>
            <div class="food-details">
              <h3>{{ food.name }}</h3>
              <p class="expiry-info">已过期 {{ Math.abs(getDaysUntilExpiry(food.expiry_date)) }} 天</p>
            </div>
          </div>
          <div class="food-actions">
            <button @click="deleteFood(food.id)" class="btn-delete">丢弃</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 按分类显示食材 -->
    <div v-for="category in store.categories" :key="category.id" class="category-section">
      <h2>{{ category.icon }} {{ category.name }}</h2>
      <div v-if="getFoodsByCategory(category.id).length === 0" class="empty-hint">
        暂无食材
      </div>
      <div v-else class="food-list">
        <div v-for="food in getFoodsByCategory(category.id)" :key="food.id" class="food-card">
          <div class="food-info">
            <span class="food-icon">{{ category.icon }}</span>
            <div class="food-details">
              <h3>{{ food.name }}</h3>
              <p class="purchase-info">
                {{ formatDate(food.purchase_date) }} 购入
                <span v-if="food.expiry_date" class="expiry-date">
                  · {{ food.expiry_date }} 过期
                </span>
              </p>
            </div>
          </div>
          <div class="food-actions">
            <span class="quantity">{{ food.quantity }} {{ food.unit }}</span>
            <button @click="consumeFood(food)" class="btn-consume">使用</button>
            <button @click="deleteFood(food.id)" class="btn-delete">删除</button>
          </div>
        </div>
      </div>
    </div>

    <!-- 加载状态 -->
    <div v-if="store.loading" class="loading">加载中...</div>
  </div>
</template>

<script setup>
import { useFoodStore } from '../stores/food'

const store = useFoodStore()

function getFoodsByCategory(categoryId) {
  return store.foods.filter(food => food.category_id === categoryId)
}

function getCategoryIcon(categoryId) {
  const category = store.categories.find(c => c.id === categoryId)
  return category ? category.icon : '📦'
}

function getDaysUntilExpiry(expiryDate) {
  if (!expiryDate) return null
  const now = new Date()
  const expiry = new Date(expiryDate)
  const diffTime = expiry - now
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

function formatDate(dateStr) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}月${date.getDate()}日`
}

async function consumeFood(food) {
  const quantity = prompt(`使用多少 ${food.name}？（当前：${food.quantity} ${food.unit}）`, '1')
  if (!quantity || isNaN(quantity) || quantity <= 0) return
  
  const numQuantity = parseFloat(quantity)
  if (numQuantity > food.quantity) {
    alert('使用数量不能超过库存数量')
    return
  }
  
  try {
    await store.consumeFood(food.id, numQuantity, '使用')
  } catch (e) {
    alert('操作失败：' + e.message)
  }
}

async function deleteFood(foodId) {
  if (!confirm('确定要删除这个食材吗？')) return
  
  try {
    await store.deleteFood(foodId)
  } catch (e) {
    alert('删除失败：' + e.message)
  }
}
</script>

<style scoped>
.home-view {
  padding-bottom: 2rem;
}

.stats-card {
  display: flex;
  justify-content: space-around;
  background: white;
  border-radius: 12px;
  padding: 1rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.stat-item {
  text-align: center;
}

.stat-number {
  display: block;
  font-size: 2rem;
  font-weight: bold;
  color: #4CAF50;
}

.stat-item.warning .stat-number {
  color: #FF9800;
}

.stat-item.danger .stat-number {
  color: #F44336;
}

.stat-label {
  display: block;
  font-size: 0.85rem;
  color: #666;
  margin-top: 0.25rem;
}

.warning-section,
.expired-section,
.category-section {
  margin-bottom: 1.5rem;
}

h2 {
  font-size: 1.2rem;
  margin-bottom: 0.75rem;
  color: #333;
}

.food-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.food-card {
  background: white;
  border-radius: 12px;
  padding: 1rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.food-card.warning {
  border-left: 4px solid #FF9800;
}

.food-card.expired {
  border-left: 4px solid #F44336;
  background: #FFF5F5;
}

.food-info {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
}

.food-icon {
  font-size: 2rem;
}

.food-details h3 {
  margin: 0;
  font-size: 1rem;
  color: #333;
}

.expiry-info,
.purchase-info {
  margin: 0.25rem 0 0 0;
  font-size: 0.85rem;
  color: #666;
}

.food-card.warning .expiry-info {
  color: #FF9800;
  font-weight: bold;
}

.food-card.expired .expiry-info {
  color: #F44336;
  font-weight: bold;
}

.food-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.quantity {
  font-size: 0.9rem;
  color: #666;
  margin-right: 0.5rem;
}

.btn-consume,
.btn-delete {
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-consume {
  background: #4CAF50;
  color: white;
}

.btn-consume:hover {
  background: #45a049;
}

.btn-delete {
  background: #f0f0f0;
  color: #666;
}

.btn-delete:hover {
  background: #F44336;
  color: white;
}

.empty-hint {
  text-align: center;
  color: #999;
  padding: 1rem;
  font-size: 0.9rem;
}

.loading {
  text-align: center;
  padding: 2rem;
  color: #666;
}
</style>

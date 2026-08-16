<template>
  <div class="food-detail-view">
    <div v-if="food" class="detail-card">
      <div class="header">
        <span class="icon">{{ getCategoryIcon(food.category_id) }}</span>
        <div>
          <h1>{{ food.name }}</h1>
          <p class="category">{{ getCategoryName(food.category_id) }}</p>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-item">
          <span class="label">数量</span>
          <span class="value">{{ food.quantity }} {{ food.unit }}</span>
        </div>
        <div class="info-item">
          <span class="label">存放位置</span>
          <span class="value">{{ food.storage_location }}</span>
        </div>
        <div class="info-item">
          <span class="label">购入日期</span>
          <span class="value">{{ formatDate(food.purchase_date) }}</span>
        </div>
        <div class="info-item">
          <span class="label">过期日期</span>
          <span class="value" :class="expiryClass">
            {{ formatDate(food.expiry_date) }}
            <span v-if="daysUntilExpiry !== null" class="days-hint">
              ({{ daysUntilExpiry >= 0 ? `还剩${daysUntilExpiry}天` : `已过期${Math.abs(daysUntilExpiry)}天` }})
            </span>
          </span>
        </div>
      </div>

      <div v-if="food.notes" class="notes">
        <h3>备注</h3>
        <p>{{ food.notes }}</p>
      </div>

      <div class="actions">
        <button @click="consume" class="btn-consume">使用食材</button>
        <button @click="remove" class="btn-delete">删除</button>
      </div>

      <div v-if="logs.length > 0" class="logs-section">
        <h3>操作记录</h3>
        <div class="log-list">
          <div v-for="log in logs" :key="log.id" class="log-item" :class="log.action">
            <span class="action-badge">{{ log.action === 'in' ? '入库' : '出库' }}</span>
            <span class="quantity">{{ log.quantity_change }} {{ food.unit }}</span>
            <span class="reason">{{ log.reason || '-' }}</span>
            <span class="time">{{ formatDateTime(log.created_at) }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="loading">加载中...</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useFoodStore } from '../stores/food'
import axios from 'axios'

const route = useRoute()
const router = useRouter()
const store = useFoodStore()

const food = ref(null)
const logs = ref([])

const daysUntilExpiry = computed(() => {
  if (!food.value?.expiry_date) return null
  const now = new Date()
  const expiry = new Date(food.value.expiry_date)
  return Math.ceil((expiry - now) / (1000 * 60 * 60 * 24))
})

const expiryClass = computed(() => {
  if (daysUntilExpiry.value === null) return ''
  if (daysUntilExpiry.value < 0) return 'expired'
  if (daysUntilExpiry.value <= 3) return 'expiring'
  return ''
})

function getCategoryIcon(categoryId) {
  const category = store.categories.find(c => c.id === categoryId)
  return category ? category.icon : '📦'
}

function getCategoryName(categoryId) {
  const category = store.categories.find(c => c.id === categoryId)
  return category ? category.name : '未分类'
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleDateString('zh-CN')
}

function formatDateTime(dateStr) {
  if (!dateStr) return '-'
  return new Date(dateStr).toLocaleString('zh-CN')
}

async function loadFood() {
  try {
    const res = await axios.get(`/api/foods/${route.params.id}`)
    food.value = res.data.data
  } catch (error) {
    alert('加载失败：' + error.message)
  }
}

async function loadLogs() {
  try {
    const res = await axios.get(`/api/foods/${route.params.id}/logs`)
    logs.value = res.data.data || []
  } catch (error) {
    console.error('加载日志失败:', error)
  }
}

async function consume() {
  const quantity = prompt(`使用多少？（当前：${food.value.quantity} ${food.value.unit}）`, '1')
  if (!quantity || isNaN(quantity) || quantity <= 0) return
  
  const numQuantity = parseFloat(quantity)
  if (numQuantity > food.value.quantity) {
    alert('使用数量不能超过库存数量')
    return
  }
  
  try {
    await store.consumeFood(food.value.id, numQuantity, '使用')
    await loadFood()
    await loadLogs()
  } catch (e) {
    alert('操作失败：' + e.message)
  }
}

async function remove() {
  if (!confirm('确定要删除这个食材吗？')) return
  
  try {
    await store.deleteFood(food.value.id)
    router.push('/')
  } catch (e) {
    alert('删除失败：' + e.message)
  }
}

onMounted(() => {
  loadFood()
  loadLogs()
})
</script>

<style scoped>
.food-detail-view {
  padding-bottom: 2rem;
}

.detail-card {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.5rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e0e0e0;
}

.header .icon {
  font-size: 3rem;
}

.header h1 {
  margin: 0;
  font-size: 1.5rem;
  color: #333;
}

.header .category {
  margin: 0.25rem 0 0 0;
  color: #666;
  font-size: 0.9rem;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.info-item .label {
  font-size: 0.85rem;
  color: #666;
}

.info-item .value {
  font-size: 1rem;
  font-weight: 500;
  color: #333;
}

.info-item .value.expired {
  color: #F44336;
}

.info-item .value.expiring {
  color: #FF9800;
}

.days-hint {
  font-size: 0.8rem;
  font-weight: normal;
}

.notes {
  background: #f9f9f9;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1.5rem;
}

.notes h3 {
  margin: 0 0 0.5rem 0;
  font-size: 0.9rem;
  color: #666;
}

.notes p {
  margin: 0;
  color: #333;
}

.actions {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
}

.btn-consume,
.btn-delete {
  flex: 1;
  padding: 0.75rem;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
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

.logs-section h3 {
  font-size: 1rem;
  margin-bottom: 0.75rem;
  color: #333;
}

.log-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.log-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem;
  background: #f9f9f9;
  border-radius: 8px;
  font-size: 0.85rem;
}

.action-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
}

.log-item.in .action-badge {
  background: #E8F5E9;
  color: #4CAF50;
}

.log-item.out .action-badge {
  background: #FFF3E0;
  color: #FF9800;
}

.log-item .quantity {
  font-weight: 500;
  color: #333;
}

.log-item .reason {
  flex: 1;
  color: #666;
}

.log-item .time {
  color: #999;
  font-size: 0.75rem;
}

.loading {
  text-align: center;
  padding: 2rem;
  color: #666;
}
</style>

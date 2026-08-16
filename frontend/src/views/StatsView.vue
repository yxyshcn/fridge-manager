<template>
  <div class="stats-view">
    <h1>冰箱统计</h1>

    <div v-if="store.stats" class="stats-container">
      <!-- 概览卡片 -->
      <div class="overview-card">
        <div class="stat-row">
          <div class="stat-item">
            <span class="stat-number">{{ store.stats.summary.total_items }}</span>
            <span class="stat-label">食材种类</span>
          </div>
          <div class="stat-item">
            <span class="stat-number">{{ store.stats.summary.total_quantity }}</span>
            <span class="stat-label">总数量</span>
          </div>
        </div>
        <div class="stat-row">
          <div class="stat-item warning">
            <span class="stat-number">{{ store.stats.summary.expiring_count }}</span>
            <span class="stat-label">即将过期</span>
          </div>
          <div class="stat-item danger">
            <span class="stat-number">{{ store.stats.summary.expired_count }}</span>
            <span class="stat-label">已过期</span>
          </div>
        </div>
      </div>

      <!-- 分类统计 -->
      <div class="section-card">
        <h2>📊 分类统计</h2>
        <div class="category-list">
          <div v-for="cat in store.stats.byCategory" :key="cat.name" class="category-item">
            <span class="category-icon">{{ cat.icon }}</span>
            <span class="category-name">{{ cat.name }}</span>
            <span class="category-count">{{ cat.count }} 种</span>
            <div class="progress-bar">
              <div 
                class="progress-fill" 
                :style="{ width: getCategoryPercentage(cat.count) + '%' }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 存放位置统计 -->
      <div class="section-card">
        <h2>📍 存放位置</h2>
        <div class="location-list">
          <div v-for="loc in store.stats.byLocation" :key="loc.storage_location" class="location-item">
            <span class="location-name">{{ loc.storage_location }}</span>
            <span class="location-count">{{ loc.count }} 种</span>
          </div>
        </div>
      </div>

      <!-- 健康建议 -->
      <div class="section-card tips">
        <h2>💡 健康建议</h2>
        <ul>
          <li v-if="store.stats.summary.expiring_count > 0">
            有 {{ store.stats.summary.expiring_count }} 种食材即将过期，请尽快使用
          </li>
          <li v-if="store.stats.summary.expired_count > 0">
            有 {{ store.stats.summary.expired_count }} 种食材已过期，建议立即清理
          </li>
          <li v-if="store.stats.summary.expiring_count === 0 && store.stats.summary.expired_count === 0">
            冰箱管理得很好！所有食材都在保质期内 👍
          </li>
          <li>建议定期检查冰箱，遵循"先进先出"原则</li>
        </ul>
      </div>
    </div>

    <div v-else class="loading">加载中...</div>
  </div>
</template>

<script setup>
import { onMounted, computed } from 'vue'
import { useFoodStore } from '../stores/food'

const store = useFoodStore()

const maxCategoryCount = computed(() => {
  if (!store.stats?.byCategory) return 1
  return Math.max(...store.stats.byCategory.map(c => c.count), 1)
})

function getCategoryPercentage(count) {
  return (count / maxCategoryCount.value) * 100
}

onMounted(() => {
  store.fetchStats()
})
</script>

<style scoped>
.stats-view {
  padding-bottom: 2rem;
}

h1 {
  font-size: 1.5rem;
  margin-bottom: 1.5rem;
  color: #333;
}

.stats-container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.overview-card {
  background: linear-gradient(135deg, #4CAF50, #45a049);
  border-radius: 12px;
  padding: 1.5rem;
  color: white;
  box-shadow: 0 4px 12px rgba(76, 175, 80, 0.3);
}

.stat-row {
  display: flex;
  justify-content: space-around;
  margin-bottom: 1rem;
}

.stat-row:last-child {
  margin-bottom: 0;
}

.stat-item {
  text-align: center;
}

.stat-number {
  display: block;
  font-size: 2.5rem;
  font-weight: bold;
  line-height: 1;
}

.stat-item.warning .stat-number {
  color: #FFC107;
}

.stat-item.danger .stat-number {
  color: #FF5252;
}

.stat-label {
  display: block;
  font-size: 0.9rem;
  margin-top: 0.5rem;
  opacity: 0.9;
}

.section-card {
  background: white;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.section-card h2 {
  font-size: 1.1rem;
  margin: 0 0 1rem 0;
  color: #333;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.category-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  grid-template-rows: auto auto;
  gap: 0.25rem 0.5rem;
  align-items: center;
}

.category-icon {
  font-size: 1.5rem;
  grid-row: 1 / 3;
}

.category-name {
  font-weight: 500;
  color: #333;
}

.category-count {
  font-size: 0.9rem;
  color: #666;
  text-align: right;
}

.progress-bar {
  grid-column: 2 / 4;
  height: 6px;
  background: #f0f0f0;
  border-radius: 3px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #81C784);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.location-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.location-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  background: #f9f9f9;
  border-radius: 8px;
}

.location-name {
  font-weight: 500;
  color: #333;
}

.location-count {
  font-size: 0.9rem;
  color: #666;
}

.section-card.tips {
  background: #FFF8E1;
  border-left: 4px solid #FFC107;
}

.section-card.tips h2 {
  color: #F57C00;
}

.section-card.tips ul {
  margin: 0;
  padding-left: 1.5rem;
}

.section-card.tips li {
  margin-bottom: 0.5rem;
  color: #5D4037;
  line-height: 1.5;
}

.section-card.tips li:last-child {
  margin-bottom: 0;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #666;
  font-size: 1.1rem;
}
</style>

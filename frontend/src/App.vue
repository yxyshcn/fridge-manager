<template>
  <div id="app">
    <header class="app-header">
      <h1>🧊 冰箱管家</h1>
      <nav>
        <router-link to="/" class="nav-btn">首页</router-link>
        <router-link to="/add" class="nav-btn">添加</router-link>
        <router-link to="/stats" class="nav-btn">统计</router-link>
      </nav>
    </header>
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useFoodStore } from './stores/food'

const store = useFoodStore()

onMounted(() => {
  store.fetchFoods()
  store.fetchCategories()
})
</script>

<style scoped>
.app-header {
  background: linear-gradient(135deg, #4CAF50, #45a049);
  color: white;
  padding: 1rem;
  text-align: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.app-header h1 {
  margin: 0 0 0.5rem 0;
  font-size: 1.5rem;
}

nav {
  display: flex;
  justify-content: center;
  gap: 1rem;
}

.nav-btn {
  color: white;
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  background: rgba(255,255,255,0.2);
  transition: background 0.3s;
}

.nav-btn:hover,
.nav-btn.router-link-active {
  background: rgba(255,255,255,0.4);
}

.app-main {
  padding: 1rem;
  max-width: 600px;
  margin: 0 auto;
}
</style>

import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('../views/HomeView.vue')
  },
  {
    path: '/add',
    name: 'add',
    component: () => import('../views/AddFoodView.vue')
  },
  {
    path: '/food/:id',
    name: 'food-detail',
    component: () => import('../views/FoodDetailView.vue')
  },
  {
    path: '/stats',
    name: 'stats',
    component: () => import('../views/StatsView.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router

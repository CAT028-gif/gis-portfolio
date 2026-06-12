import { createRouter, createWebHashHistory } from 'vue-router'
import MapPage from '../views/MapPage.vue'
import DataPage from '../views/DataPage.vue'
import AboutPage from '../views/AboutPage.vue'

const routes = [
  {
    path: '/',
    name: 'Map',
    component: MapPage,
    meta: { title: '地图', icon: '&#x1F5FA;' },
  },
  {
    path: '/data',
    name: 'Data',
    component: DataPage,
    meta: { title: '数据', icon: '&#x1F4CA;' },
  },
  {
    path: '/about',
    name: 'About',
    component: AboutPage,
    meta: { title: '关于', icon: '&#x2139;' },
  },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

export default router
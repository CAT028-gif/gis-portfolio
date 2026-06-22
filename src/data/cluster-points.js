/**
 * 聚合点演示数据生成器
 * 生成 500+ 个随机点分布在中国主要城市群，用于测试点聚合效果
 */

/** 城市群中心定义 — 每个城市群生成随机散点 */
const CLUSTERS = [
  { name: '北京', lat: 39.9042, lng: 116.4074, radius: 0.8, count: 80 },
  { name: '上海', lat: 31.2304, lng: 121.4737, radius: 0.6, count: 70 },
  { name: '广州', lat: 23.1291, lng: 113.2644, radius: 0.7, count: 65 },
  { name: '深圳', lat: 22.5431, lng: 114.0579, radius: 0.5, count: 60 },
  { name: '成都', lat: 30.5728, lng: 104.0668, radius: 0.6, count: 55 },
  { name: '杭州', lat: 30.2741, lng: 120.1551, radius: 0.5, count: 50 },
  { name: '武汉', lat: 30.5931, lng: 114.3054, radius: 0.5, count: 50 },
  { name: '西安', lat: 34.2611, lng: 108.9402, radius: 0.5, count: 45 },
  { name: '重庆', lat: 29.5630, lng: 106.5516, radius: 0.5, count: 45 },
  { name: '南京', lat: 32.0617, lng: 118.7778, radius: 0.4, count: 40 },
  { name: '天津', lat: 39.1252, lng: 117.1908, radius: 0.4, count: 40 },
  { name: '青岛', lat: 36.0821, lng: 120.3552, radius: 0.35, count: 30 },
  { name: '大连', lat: 38.9140, lng: 121.6147, radius: 0.35, count: 30 },
  { name: '昆明', lat: 24.8770, lng: 102.8334, radius: 0.35, count: 30 },
  { name: '郑州', lat: 34.7466, lng: 113.6253, radius: 0.35, count: 30 },
  { name: '长沙', lat: 28.2282, lng: 112.9388, radius: 0.35, count: 30 },
  { name: '厦门', lat: 24.4798, lng: 118.0894, radius: 0.3, count: 25 },
  { name: '沈阳', lat: 41.8057, lng: 123.4315, radius: 0.3, count: 25 },
  { name: '哈尔滨', lat: 45.8038, lng: 126.5350, radius: 0.3, count: 25 },
  { name: '乌鲁木齐', lat: 43.8256, lng: 87.6168, radius: 0.3, count: 20 },
  { name: '拉萨', lat: 29.6473, lng: 91.1172, radius: 0.25, count: 15 },
]

/** 点位类型 */
const CATEGORIES = ['餐饮', '住宿', '购物', '交通', '医疗', '教育', '金融', '休闲']

/**
 * 生成单个城市群的点位
 * 使用正态分布 + 随机偏移，模拟真实地理分布
 */
function generateClusterPoints(cluster) {
  const points = []
  for (let i = 0; i < cluster.count; i++) {
    // Box-Muller 变换生成正态分布随机偏移
    const u1 = Math.random()
    const u2 = Math.random()
    const r = cluster.radius * Math.sqrt(-2 * Math.log(u1)) * 0.5
    const theta = u2 * 2 * Math.PI
    const dLat = r * Math.cos(theta)
    const dLng = r * Math.sin(theta) / Math.cos(cluster.lat * Math.PI / 180)

    const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]
    points.push({
      lat: cluster.lat + dLat,
      lng: cluster.lng + dLng,
      name: `${cluster.name}${cat}${i + 1}`,
      city: cluster.name,
      category: cat,
      id: `${cluster.name}-${i}`,
    })
  }
  return points
}

/** 生成所有聚合点数据 */
export function generateClusterData() {
  const allPoints = []
  CLUSTERS.forEach((c) => {
    allPoints.push(...generateClusterPoints(c))
  })
  return allPoints
}

/** 城市群定义（用于图例） */
export { CLUSTERS, CATEGORIES }
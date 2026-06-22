/**
 * 个人足迹数据 — 去过的地方
 * 周雨新的旅行/学习/生活轨迹
 */
export default {
  type: 'FeatureCollection',
  features: [
    // ===== 学习/生活过的城市 =====
    { type: 'Feature', properties: { name: '武汉', visit_date: '2022-09', category: '学习', description: '大学就读城市，学习 WebGIS 专业', duration: '长期', rating: 5 }, geometry: { type: 'Point', coordinates: [114.3054, 30.5931] } },
    { type: 'Feature', properties: { name: '北京', visit_date: '2023-07', category: '实习', description: '暑期 GIS 开发实习，学习 Vue3 前端开发', duration: '2个月', rating: 5 }, geometry: { type: 'Point', coordinates: [116.4074, 39.9042] } },
    { type: 'Feature', properties: { name: '上海', visit_date: '2024-03', category: '学习', description: '参加 GIS 开发者大会，了解最新技术', duration: '1周', rating: 4 }, geometry: { type: 'Point', coordinates: [121.4737, 31.2304] } },
    { type: 'Feature', properties: { name: '深圳', visit_date: '2024-08', category: '实习', description: '在科技公司实习，参与地图可视化项目', duration: '1个月', rating: 4 }, geometry: { type: 'Point', coordinates: [114.0579, 22.5431] } },

    // ===== 旅行过的城市 =====
    { type: 'Feature', properties: { name: '成都', visit_date: '2023-05', category: '旅行', description: '五一假期，品尝火锅看熊猫', duration: '5天', rating: 5 }, geometry: { type: 'Point', coordinates: [104.0668, 30.5728] } },
    { type: 'Feature', properties: { name: '西安', visit_date: '2023-10', category: '旅行', description: '国庆游兵马俑、古城墙', duration: '4天', rating: 5 }, geometry: { type: 'Point', coordinates: [108.9402, 34.2611] } },
    { type: 'Feature', properties: { name: '杭州', visit_date: '2024-04', category: '旅行', description: '西湖骑行，感受江南韵味', duration: '3天', rating: 4 }, geometry: { type: 'Point', coordinates: [120.1551, 30.2741] } },
    { type: 'Feature', properties: { name: '南京', visit_date: '2024-05', category: '旅行', description: '中山陵、夫子庙，金陵古都', duration: '3天', rating: 4 }, geometry: { type: 'Point', coordinates: [118.7969, 32.0603] } },
    { type: 'Feature', properties: { name: '长沙', visit_date: '2024-06', category: '旅行', description: '橘子洲头、岳麓山，茶颜悦色', duration: '3天', rating: 4 }, geometry: { type: 'Point', coordinates: [112.9388, 28.2278] } },
    { type: 'Feature', properties: { name: '重庆', visit_date: '2024-10', category: '旅行', description: '洪崖洞夜景、长江索道', duration: '4天', rating: 5 }, geometry: { type: 'Point', coordinates: [106.5516, 29.5630] } },
    { type: 'Feature', properties: { name: '厦门', visit_date: '2025-01', category: '旅行', description: '鼓浪屿、环岛路骑行', duration: '4天', rating: 4 }, geometry: { type: 'Point', coordinates: [118.0894, 24.4798] } },
    { type: 'Feature', properties: { name: '昆明', visit_date: '2025-04', category: '旅行', description: '滇池、石林，春城花海', duration: '5天', rating: 4 }, geometry: { type: 'Point', coordinates: [102.8334, 24.8770] } },
    { type: 'Feature', properties: { name: '广州', visit_date: '2025-06', category: '旅行', description: '珠江夜游、广州塔', duration: '3天', rating: 4 }, geometry: { type: 'Point', coordinates: [113.2644, 23.1291] } },
    { type: 'Feature', properties: { name: '青岛', visit_date: '2025-07', category: '旅行', description: '栈桥、八大关，啤酒节', duration: '4天', rating: 5 }, geometry: { type: 'Point', coordinates: [120.3552, 36.0821] } },
    { type: 'Feature', properties: { name: '苏州', visit_date: '2025-09', category: '旅行', description: '拙政园、平江路，江南园林', duration: '2天', rating: 4 }, geometry: { type: 'Point', coordinates: [120.5946, 31.2990] } },
    { type: 'Feature', properties: { name: '天津', visit_date: '2025-10', category: '旅行', description: '意式风情区、五大道', duration: '2天', rating: 3 }, geometry: { type: 'Point', coordinates: [117.1908, 39.1252] } },
    { type: 'Feature', properties: { name: '呼和浩特', visit_date: '2025-12', category: '旅行', description: '草原沙漠之旅，体验蒙古文化', duration: '4天', rating: 4 }, geometry: { type: 'Point', coordinates: [111.7490, 40.8424] } },
    { type: 'Feature', properties: { name: '三亚', visit_date: '2026-01', category: '旅行', description: '天涯海角、亚龙湾，冬日暖阳', duration: '5天', rating: 5 }, geometry: { type: 'Point', coordinates: [109.5082, 18.2528] } },
    { type: 'Feature', properties: { name: '哈尔滨', visit_date: '2026-02', category: '旅行', description: '冰雪大世界、中央大街', duration: '4天', rating: 5 }, geometry: { type: 'Point', coordinates: [126.6424, 45.7567] } },
    { type: 'Feature', properties: { name: '郑州', visit_date: '2026-03', category: '旅行', description: '少林寺、嵩山少林', duration: '3天', rating: 3 }, geometry: { type: 'Point', coordinates: [113.6654, 34.7580] } },
    { type: 'Feature', properties: { name: '大理', visit_date: '2026-04', category: '旅行', description: '洱海骑行、苍山索道', duration: '4天', rating: 5 }, geometry: { type: 'Point', coordinates: [100.2299, 25.6065] } },
  ],
}
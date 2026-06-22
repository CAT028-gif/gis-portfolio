/** 点要素演示数据 — 中国主要城市分类 */
export default {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', properties: { name: '北京', category: 'capital', population: 2154, area_km2: 16411, score: 95 }, geometry: { type: 'Point', coordinates: [116.4074, 39.9042] } },
    { type: 'Feature', properties: { name: '上海', category: 'capital', population: 2424, area_km2: 6341, score: 93 }, geometry: { type: 'Point', coordinates: [121.4737, 31.2304] } },
    { type: 'Feature', properties: { name: '广州', category: 'capital', population: 1490, area_km2: 7434, score: 88 }, geometry: { type: 'Point', coordinates: [113.2644, 23.1291] } },
    { type: 'Feature', properties: { name: '深圳', category: 'capital', population: 1303, area_km2: 1997, score: 90 }, geometry: { type: 'Point', coordinates: [114.0579, 22.5431] } },
    { type: 'Feature', properties: { name: '天津', category: 'port', population: 1560, area_km2: 11917, score: 72 }, geometry: { type: 'Point', coordinates: [117.1908, 39.1252] } },
    { type: 'Feature', properties: { name: '青岛', category: 'port', population: 910, area_km2: 11282, score: 70 }, geometry: { type: 'Point', coordinates: [120.3552, 36.0821] } },
    { type: 'Feature', properties: { name: '大连', category: 'port', population: 700, area_km2: 13237, score: 68 }, geometry: { type: 'Point', coordinates: [121.6147, 38.9140] } },
    { type: 'Feature', properties: { name: '成都', category: 'inland', population: 1633, area_km2: 14335, score: 82 }, geometry: { type: 'Point', coordinates: [104.0668, 30.5728] } },
    { type: 'Feature', properties: { name: '武汉', category: 'inland', population: 1108, area_km2: 8549, score: 75 }, geometry: { type: 'Point', coordinates: [114.3054, 30.5931] } },
    { type: 'Feature', properties: { name: '西安', category: 'inland', population: 1000, area_km2: 10752, score: 65 }, geometry: { type: 'Point', coordinates: [108.9402, 34.2611] } },
    { type: 'Feature', properties: { name: '重庆', category: 'inland', population: 3102, area_km2: 82400, score: 78 }, geometry: { type: 'Point', coordinates: [106.5516, 29.5630] } },
    { type: 'Feature', properties: { name: '杭州', category: 'tourist', population: 1036, area_km2: 16850, score: 85 }, geometry: { type: 'Point', coordinates: [120.1551, 30.2741] } },
    { type: 'Feature', properties: { name: '昆明', category: 'tourist', population: 695, area_km2: 21473, score: 72 }, geometry: { type: 'Point', coordinates: [102.8334, 24.8770] } },
    { type: 'Feature', properties: { name: '厦门', category: 'tourist', population: 411, area_km2: 1700, score: 80 }, geometry: { type: 'Point', coordinates: [118.0894, 24.4798] } },
    { type: 'Feature', properties: { name: '拉萨', category: 'tourist', population: 56, area_km2: 29518, score: 60 }, geometry: { type: 'Point', coordinates: [91.1172, 29.6473] } },
  ],
}
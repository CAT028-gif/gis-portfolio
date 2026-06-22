/**
 * 个人兴趣点分类数据 — 武汉及周边
 * 包含：学习/美食/景点/购物/交通 五大类
 */
export default {
  type: 'FeatureCollection',
  features: [
    // ===== 学习相关 (study) =====
    { type: 'Feature', properties: { name: '主校区图书馆', category: '学习', subcategory: '图书馆', rating: 5, desc: '日常上自习、查阅GIS专业书籍', hours: '08:00-22:00' }, geometry: { type: 'Point', coordinates: [114.3550, 30.5350] } },
    { type: 'Feature', properties: { name: 'GIS实验室', category: '学习', subcategory: '实验室', rating: 5, desc: '学习 ArcGIS / QGIS / WebGIS 开发', hours: '08:00-21:00' }, geometry: { type: 'Point', coordinates: [114.3560, 30.5340] } },
    { type: 'Feature', properties: { name: '教学楼A区', category: '学习', subcategory: '教室', rating: 4, desc: '日常上课地点', hours: '07:00-22:00' }, geometry: { type: 'Point', coordinates: [114.3540, 30.5360] } },
    { type: 'Feature', properties: { name: '计算机中心', category: '学习', subcategory: '机房', rating: 4, desc: '编程实践、Vue3 项目开发', hours: '08:00-21:00' }, geometry: { type: 'Point', coordinates: [114.3570, 30.5355] } },
    { type: 'Feature', properties: { name: '省图书馆', category: '学习', subcategory: '图书馆', rating: 4, desc: '周末查阅资料，数据库丰富', hours: '09:00-20:00' }, geometry: { type: 'Point', coordinates: [114.3360, 30.5570] } },

    // ===== 美食 (food) =====
    { type: 'Feature', properties: { name: '户部巷美食街', category: '美食', subcategory: '小吃街', rating: 5, desc: '热干面、豆皮、面窝，武汉过早圣地', hours: '06:00-22:00' }, geometry: { type: 'Point', coordinates: [114.2956, 30.5480] } },
    { type: 'Feature', properties: { name: '吉庆街夜市', category: '美食', subcategory: '夜市', rating: 5, desc: '小龙虾、烧烤、鸭脖，夜宵首选', hours: '18:00-02:00' }, geometry: { type: 'Point', coordinates: [114.2920, 30.5870] } },
    { type: 'Feature', properties: { name: '蔡林记热干面(总店)', category: '美食', subcategory: '面馆', rating: 5, desc: '武汉热干面代表，芝麻酱浓郁', hours: '06:00-20:00' }, geometry: { type: 'Point', coordinates: [114.2880, 30.5830] } },
    { type: 'Feature', properties: { name: '老通城豆皮', category: '美食', subcategory: '小吃', rating: 4, desc: '三鲜豆皮，外酥里嫩，武汉特色', hours: '07:00-19:00' }, geometry: { type: 'Point', coordinates: [114.2900, 30.5850] } },
    { type: 'Feature', properties: { name: '靓靓蒸虾(总店)', category: '美食', subcategory: '小龙虾', rating: 5, desc: '夏季必去，油焖大虾一绝', hours: '11:00-02:00' }, geometry: { type: 'Point', coordinates: [114.3100, 30.5700] } },
    { type: 'Feature', properties: { name: '四季美汤包', category: '美食', subcategory: '小吃', rating: 4, desc: '皮薄馅多，汤汁鲜美', hours: '07:00-20:00' }, geometry: { type: 'Point', coordinates: [114.2910, 30.5840] } },
    { type: 'Feature', properties: { name: '光谷美食广场', category: '美食', subcategory: '美食广场', rating: 4, desc: '各种美食汇聚，学生党最爱', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.4050, 30.5070] } },
    { type: 'Feature', properties: { name: '校内食堂三楼', category: '美食', subcategory: '食堂', rating: 3, desc: '性价比高，学生日常餐饮', hours: '06:30-20:30' }, geometry: { type: 'Point', coordinates: [114.3555, 30.5345] } },

    // ===== 景点 (scenic) =====
    { type: 'Feature', properties: { name: '黄鹤楼', category: '景点', subcategory: '历史建筑', rating: 5, desc: '天下江山第一楼，武汉地标', hours: '08:00-17:00' }, geometry: { type: 'Point', coordinates: [114.3020, 30.5446] } },
    { type: 'Feature', properties: { name: '东湖风景区', category: '景点', subcategory: '自然风光', rating: 5, desc: '骑行、赏花、看日落，城中湖', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.3800, 30.5500] } },
    { type: 'Feature', properties: { name: '武汉大学', category: '景点', subcategory: '校园', rating: 5, desc: '最美大学，樱花季必去', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.3640, 30.5358] } },
    { type: 'Feature', properties: { name: '湖北省博物馆', category: '景点', subcategory: '博物馆', rating: 5, desc: '曾侯乙编钟、越王勾践剑', hours: '09:00-17:00' }, geometry: { type: 'Point', coordinates: [114.3650, 30.5580] } },
    { type: 'Feature', properties: { name: '汉口江滩', category: '景点', subcategory: '滨江', rating: 4, desc: '长江沿岸散步，夜景绝美', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.3050, 30.5870] } },
    { type: 'Feature', properties: { name: '归元禅寺', category: '景点', subcategory: '寺庙', rating: 4, desc: '武汉四大佛教丛林之首', hours: '08:00-17:00' }, geometry: { type: 'Point', coordinates: [114.2600, 30.5450] } },
    { type: 'Feature', properties: { name: '武汉长江大桥', category: '景点', subcategory: '桥梁', rating: 5, desc: '万里长江第一桥，徒步过江', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.2930, 30.5480] } },
    { type: 'Feature', properties: { name: '昙华林', category: '景点', subcategory: '文艺街区', rating: 4, desc: '文艺小店、咖啡馆，拍照打卡', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.3150, 30.5450] } },

    // ===== 购物 (shopping) =====
    { type: 'Feature', properties: { name: '光谷步行街', category: '购物', subcategory: '商业街', rating: 4, desc: '大学生购物天堂，品牌齐全', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.4000, 30.5050] } },
    { type: 'Feature', properties: { name: '楚河汉街', category: '购物', subcategory: '商业街', rating: 5, desc: '高端购物+美食+夜景', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.3410, 30.5600] } },
    { type: 'Feature', properties: { name: '江汉路步行街', category: '购物', subcategory: '商业街', rating: 5, desc: '百年商业街，历史建筑+购物', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.2910, 30.5810] } },
    { type: 'Feature', properties: { name: '武商梦时代', category: '购物', subcategory: '商场', rating: 4, desc: '武汉最大购物中心', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.3400, 30.5400] } },
    { type: 'Feature', properties: { name: '群光广场', category: '购物', subcategory: '商场', rating: 4, desc: '街道口商圈，学生购物方便', hours: '10:00-22:00' }, geometry: { type: 'Point', coordinates: [114.3500, 30.5300] } },

    // ===== 交通 (transport) =====
    { type: 'Feature', properties: { name: '武汉站', category: '交通', subcategory: '高铁站', rating: 4, desc: '京广高铁枢纽，出行首选', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.4240, 30.6060] } },
    { type: 'Feature', properties: { name: '汉口站', category: '交通', subcategory: '火车站', rating: 4, desc: '历史建筑风格，普速+高铁', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.2550, 30.6180] } },
    { type: 'Feature', properties: { name: '武昌站', category: '交通', subcategory: '火车站', rating: 3, desc: '老城区火车站，出行方便', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.3160, 30.5300] } },
    { type: 'Feature', properties: { name: '天河机场', category: '交通', subcategory: '机场', rating: 4, desc: '武汉天河国际机场', hours: '全天' }, geometry: { type: 'Point', coordinates: [114.2080, 30.7838] } },
    { type: 'Feature', properties: { name: '珞雄路地铁站', category: '交通', subcategory: '地铁', rating: 5, desc: '2号线，日常出行主动脉', hours: '06:00-23:00' }, geometry: { type: 'Point', coordinates: [114.3550, 30.5330] } },
    { type: 'Feature', properties: { name: '光谷广场地铁站', category: '交通', subcategory: '地铁', rating: 5, desc: '光谷交通枢纽，换乘方便', hours: '06:00-23:00' }, geometry: { type: 'Point', coordinates: [114.3970, 30.5060] } },
  ],
}
# 三层架构地图应用

前端 Vue3 + Python 数据处理 + Java 后端

## 项目结构

```
vue3-project/
├── src/                    # 前端 — Vue3 + Leaflet
│   ├── components/
│   │   └── LeafletMap.vue
│   ├── App.vue
│   └── main.js
├── data-processing/        # 数据处理 — Python
│   ├── src/
│   │   ├── __init__.py
│   │   └── process.py
│   ├── tests/
│   │   └── test_process.py
│   └── requirements.txt
├── backend/                # 后端 — Java (Maven)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/example/App.java
│       └── test/java/com/example/AppTest.java
├── scripts/
│   └── check-env.ps1
├── package.json
├── .gitignore
└── README.md
```

## 技术栈

| 层 | 技术 | 版本 |
|----|------|------|
| 前端 | Vue 3 + Vite + Leaflet | 3.5 / 6 / 1.9.4 |
| 数据处理 | Python + geopandas | 3.13 |
| 后端 | Java + Maven + Gson | 21 / 3.9 / 2.11 |

## 快速开始

### 前端
```bash
pnpm install
pnpm dev
```

### 数据处理
```bash
cd data-processing
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m pytest
```

### 后端
```bash
cd backend
mvn compile
mvn test
```

## 环境自检
```powershell
powershell -ExecutionPolicy Bypass -File scripts\check-env.ps1
```
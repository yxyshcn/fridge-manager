# 冰箱食材管理器 - 后端

## 功能
- 食材CRUD管理
- 分类管理
- AI食材识别（百度API）
- 小票OCR识别
- 进出库日志记录

## 安装
```bash
npm install
```

## 配置
复制 `.env.example` 为 `.env` 并填入API密钥

## 运行
```bash
npm start
```

## API接口

### 食材管理
- GET /api/foods - 获取所有食材
- POST /api/foods - 添加食材
- PUT /api/foods/:id - 更新食材
- DELETE /api/foods/:id - 删除食材
- POST /api/foods/:id/consume - 减少库存
- GET /api/foods/expiring - 获取即将过期的食材
- GET /api/foods/stats/overview - 获取统计信息

### 分类管理
- GET /api/categories - 获取所有分类
- POST /api/categories - 添加分类
- PUT /api/categories/:id - 更新分类
- DELETE /api/categories/:id - 删除分类

### AI识别
- POST /api/ai/recognize - 识别食材图片
- POST /api/ai/receipt - 识别购物小票

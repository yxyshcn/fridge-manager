const express = require('express');
const multer = require('multer');
const path = require('path');
const { getDb, saveDatabase } = require('../db');

const router = express.Router();

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb(new Error('只支持图片文件'));
  }
});

// 获取所有食材
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const results = db.exec(`
      SELECT f.*, c.name as category_name, c.icon as category_icon,
             julianday(f.expiry_date) - julianday('now') as days_until_expiry
      FROM foods f
      LEFT JOIN categories c ON f.category_id = c.id
      WHERE f.quantity > 0
      ORDER BY 
        CASE 
          WHEN julianday(f.expiry_date) - julianday('now') < 0 THEN 0
          WHEN julianday(f.expiry_date) - julianday('now') < 3 THEN 1
          ELSE 2
        END,
        f.expiry_date ASC
    `);
    
    const foods = results.length > 0 ? results[0].values.map(row => {
      const obj = {};
      results[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    
    res.json({ success: true, data: foods });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取即将过期的食材
router.get('/expiring', (req, res) => {
  try {
    const db = getDb();
    const days = req.query.days || 3;
    const results = db.exec(`
      SELECT f.*, c.name as category_name, c.icon as category_icon,
             julianday(f.expiry_date) - julianday('now') as days_until_expiry
      FROM foods f
      LEFT JOIN categories c ON f.category_id = c.id
      WHERE f.quantity > 0 
        AND f.expiry_date IS NOT NULL
        AND julianday(f.expiry_date) - julianday('now') <= ?
      ORDER BY f.expiry_date ASC
    `, [days]);
    
    const foods = results.length > 0 ? results[0].values.map(row => {
      const obj = {};
      results[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    
    res.json({ success: true, data: foods });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取单个食材
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const results = db.exec(`
      SELECT f.*, c.name as category_name, c.icon as category_icon
      FROM foods f
      LEFT JOIN categories c ON f.category_id = c.id
      WHERE f.id = ?
    `, [req.params.id]);
    
    if (results.length === 0 || results[0].values.length === 0) {
      return res.status(404).json({ success: false, error: '食材不存在' });
    }
    
    const food = {};
    results[0].columns.forEach((col, i) => food[col] = results[0].values[0][i]);
    
    res.json({ success: true, data: food });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 添加食材（入库）
router.post('/', upload.single('image'), (req, res) => {
  try {
    const db = getDb();
    const { name, category_id, quantity, unit, purchase_date, expiry_date, storage_location, barcode, notes } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    
    if (!name) {
      return res.status(400).json({ success: false, error: '食材名称不能为空' });
    }
    
    db.run(`
      INSERT INTO foods (name, category_id, quantity, unit, purchase_date, expiry_date, storage_location, image_url, barcode, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name,
      category_id || null,
      quantity || 1,
      unit || '个',
      purchase_date || new Date().toISOString().split('T')[0],
      expiry_date || null,
      storage_location || '冰箱',
      image_url,
      barcode || null,
      notes || null
    ]);
    
    const result = db.exec('SELECT last_insert_rowid() as id');
    const foodId = result[0].values[0][0];
    
    // 记录入库日志
    db.run(`
      INSERT INTO food_logs (food_id, action, quantity_change, reason)
      VALUES (?, 'in', ?, ?)
    `, [foodId, quantity || 1, notes || '入库']);
    
    saveDatabase();
    
    res.json({ 
      success: true, 
      data: { id: foodId },
      message: '食材添加成功'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 更新食材
router.put('/:id', upload.single('image'), (req, res) => {
  try {
    const db = getDb();
    const { name, category_id, quantity, unit, purchase_date, expiry_date, storage_location, barcode, notes } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;
    
    if (image_url) {
      db.run(`
        UPDATE foods 
        SET name = ?, category_id = ?, quantity = ?, unit = ?, 
            purchase_date = ?, expiry_date = ?, storage_location = ?, 
            image_url = ?, barcode = ?, notes = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [name, category_id, quantity, unit, purchase_date, expiry_date, storage_location, image_url, barcode, notes, req.params.id]);
    } else {
      db.run(`
        UPDATE foods 
        SET name = ?, category_id = ?, quantity = ?, unit = ?, 
            purchase_date = ?, expiry_date = ?, storage_location = ?, 
            barcode = ?, notes = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `, [name, category_id, quantity, unit, purchase_date, expiry_date, storage_location, barcode, notes, req.params.id]);
    }
    
    saveDatabase();
    
    res.json({ success: true, message: '食材更新成功' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 减少食材数量（出库）
router.post('/:id/consume', (req, res) => {
  try {
    const db = getDb();
    const { quantity, reason } = req.body;
    
    if (!quantity || quantity <= 0) {
      return res.status(400).json({ success: false, error: '数量必须大于0' });
    }
    
    const results = db.exec('SELECT * FROM foods WHERE id = ?', [req.params.id]);
    
    if (results.length === 0 || results[0].values.length === 0) {
      return res.status(404).json({ success: false, error: '食材不存在' });
    }
    
    const food = {};
    results[0].columns.forEach((col, i) => food[col] = results[0].values[0][i]);
    
    if (food.quantity < quantity) {
      return res.status(400).json({ success: false, error: '库存不足' });
    }
    
    // 更新库存
    const newQuantity = food.quantity - quantity;
    db.run('UPDATE foods SET quantity = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [newQuantity, req.params.id]);
    
    // 记录出库日志
    db.run(`
      INSERT INTO food_logs (food_id, action, quantity_change, reason)
      VALUES (?, 'out', ?, ?)
    `, [req.params.id, quantity, reason || '使用']);
    
    saveDatabase();
    
    let message = '出库成功';
    if (newQuantity === 0) {
      message = '食材已用完';
    }
    
    res.json({ 
      success: true, 
      data: { remaining: newQuantity },
      message
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 删除食材
router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    db.run('DELETE FROM foods WHERE id = ?', [req.params.id]);
    saveDatabase();
    res.json({ success: true, message: '食材已删除' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取进出库日志
router.get('/:id/logs', (req, res) => {
  try {
    const db = getDb();
    const results = db.exec(`
      SELECT * FROM food_logs 
      WHERE food_id = ? 
      ORDER BY created_at DESC 
      LIMIT 50
    `, [req.params.id]);
    
    const logs = results.length > 0 ? results[0].values.map(row => {
      const obj = {};
      results[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取统计信息
router.get('/stats/overview', (req, res) => {
  try {
    const db = getDb();
    
    const statsResult = db.exec(`
      SELECT 
        COUNT(*) as total_items,
        SUM(quantity) as total_quantity,
        COUNT(CASE WHEN julianday(expiry_date) - julianday('now') < 0 THEN 1 END) as expired_count,
        COUNT(CASE WHEN julianday(expiry_date) - julianday('now') BETWEEN 0 AND 3 THEN 1 END) as expiring_count
      FROM foods
      WHERE quantity > 0
    `);
    
    const stats = statsResult.length > 0 ? statsResult[0].values[0] : [0, 0, 0, 0];
    
    const categoryResult = db.exec(`
      SELECT c.name, c.icon, COUNT(f.id) as count, SUM(f.quantity) as total_quantity
      FROM foods f
      LEFT JOIN categories c ON f.category_id = c.id
      WHERE f.quantity > 0
      GROUP BY c.id
      ORDER BY count DESC
    `);
    
    const byCategory = categoryResult.length > 0 ? categoryResult[0].values.map(row => {
      const obj = {};
      categoryResult[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    
    const locationResult = db.exec(`
      SELECT storage_location, COUNT(*) as count
      FROM foods
      WHERE quantity > 0
      GROUP BY storage_location
    `);
    
    const byLocation = locationResult.length > 0 ? locationResult[0].values.map(row => {
      const obj = {};
      locationResult[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    
    res.json({ 
      success: true, 
      data: {
        summary: {
          total_items: stats[0],
          total_quantity: stats[1],
          expired_count: stats[2],
          expiring_count: stats[3]
        },
        byCategory,
        byLocation
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;

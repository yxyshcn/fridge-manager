const express = require('express');
const { getDb, saveDatabase } = require('../db');

const router = express.Router();

// 获取所有分类
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const results = db.exec(`
      SELECT c.*, COUNT(f.id) as food_count
      FROM categories c
      LEFT JOIN foods f ON c.id = f.category_id AND f.quantity > 0
      GROUP BY c.id
      ORDER BY c.name
    `);
    
    const categories = results.length > 0 ? results[0].values.map(row => {
      const obj = {};
      results[0].columns.forEach((col, i) => obj[col] = row[i]);
      return obj;
    }) : [];
    
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取单个分类
router.get('/:id', (req, res) => {
  try {
    const db = getDb();
    const results = db.exec(`
      SELECT c.*, COUNT(f.id) as food_count
      FROM categories c
      LEFT JOIN foods f ON c.id = f.category_id AND f.quantity > 0
      WHERE c.id = ?
      GROUP BY c.id
    `, [req.params.id]);
    
    if (results.length === 0 || results[0].values.length === 0) {
      return res.status(404).json({ success: false, error: '分类不存在' });
    }
    
    const category = {};
    results[0].columns.forEach((col, i) => category[col] = results[0].values[0][i]);
    
    res.json({ success: true, data: category });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 添加分类
router.post('/', (req, res) => {
  try {
    const db = getDb();
    const { name, icon } = req.body;
    
    if (!name) {
      return res.status(400).json({ success: false, error: '分类名称不能为空' });
    }
    
    db.run('INSERT INTO categories (name, icon) VALUES (?, ?)', [name, icon || '📦']);
    saveDatabase();
    
    const result = db.exec('SELECT last_insert_rowid() as id');
    const categoryId = result[0].values[0][0];
    
    res.json({ 
      success: true, 
      data: { id: categoryId },
      message: '分类添加成功'
    });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ success: false, error: '分类名称已存在' });
    }
    res.status(500).json({ success: false, error: error.message });
  }
});

// 更新分类
router.put('/:id', (req, res) => {
  try {
    const db = getDb();
    const { name, icon } = req.body;
    
    db.run('UPDATE categories SET name = ?, icon = ? WHERE id = ?', [name, icon, req.params.id]);
    saveDatabase();
    
    res.json({ success: true, message: '分类更新成功' });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ success: false, error: '分类名称已存在' });
    }
    res.status(500).json({ success: false, error: error.message });
  }
});

// 删除分类
router.delete('/:id', (req, res) => {
  try {
    const db = getDb();
    
    // 检查是否有食材使用该分类
    const foodCountResult = db.exec(`
      SELECT COUNT(*) as count FROM foods WHERE category_id = ? AND quantity > 0
    `, [req.params.id]);
    
    const foodCount = foodCountResult.length > 0 ? foodCountResult[0].values[0][0] : 0;
    
    if (foodCount > 0) {
      return res.status(400).json({ 
        success: false, 
        error: `该分类下还有 ${foodCount} 种食材，无法删除`
      });
    }
    
    db.run('DELETE FROM categories WHERE id = ?', [req.params.id]);
    saveDatabase();
    
    res.json({ success: true, message: '分类已删除' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;

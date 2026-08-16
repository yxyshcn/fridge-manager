const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'fridge.db');

let db = null;

// 初始化数据库
async function initDatabase() {
  const SQL = await initSqlJs();
  
  // 如果数据库文件存在，加载它
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // 创建表
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      icon TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS foods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category_id INTEGER,
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT DEFAULT '个',
      purchase_date DATE,
      expiry_date DATE,
      storage_location TEXT DEFAULT '冰箱',
      image_url TEXT,
      barcode TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS food_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_id INTEGER NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('in', 'out')),
      quantity_change REAL NOT NULL,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE CASCADE
    )
  `);

  // 插入默认分类
  const categories = [
    ['蔬菜', '🥬'], ['水果', '🍎'], ['肉类', '🥩'], ['海鲜', '🐟'],
    ['蛋奶', '🥚'], ['豆制品', '🫘'], ['速冻', '🧊'], ['调料', '🧂'],
    ['饮料', '🥤'], ['其他', '📦']
  ];
  
  categories.forEach(([name, icon]) => {
    db.run('INSERT OR IGNORE INTO categories (name, icon) VALUES (?, ?)', [name, icon]);
  });

  // 创建索引
  db.run('CREATE INDEX IF NOT EXISTS idx_foods_category ON foods(category_id)');
  db.run('CREATE INDEX IF NOT EXISTS idx_foods_expiry ON foods(expiry_date)');
  db.run('CREATE INDEX IF NOT EXISTS idx_foods_location ON foods(storage_location)');
  db.run('CREATE INDEX IF NOT EXISTS idx_logs_food ON food_logs(food_id)');
  db.run('CREATE INDEX IF NOT EXISTS idx_logs_created ON food_logs(created_at)');

  // 保存数据库
  saveDatabase();
  
  console.log('✅ 数据库初始化完成');
  return db;
}

// 保存数据库到文件
function saveDatabase() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

// 获取数据库实例
function getDb() {
  return db;
}

module.exports = { initDatabase, saveDatabase, getDb };

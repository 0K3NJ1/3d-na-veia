const { Pool } = require('pg');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

let pool;
let isSqlite = false;

async function initDb() {
  if (pool) return pool;

  // Força SQLite se estiver explicitamente configurado ou se falhar PG em dev
  if (process.env.USE_SQLITE === 'true') {
    return initSqlite();
  }

  try {
    const dbUrl = process.env.DATABASE_URL || '';
    const needsSsl = dbUrl.includes('supabase') || process.env.NODE_ENV === 'production';

    pool = new Pool({
      connectionString: dbUrl,
      ssl: needsSsl ? { rejectUnauthorized: false } : false,
    });
    // Testa a conexão
    const client = await pool.connect();
    client.release();
    console.log('✅ Connected to PostgreSQL');
    await runMigrations(pool);
    return pool;
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.warn('⚠️ PostgreSQL connection failed. Falling back to SQLite for local testing...');
      console.warn('Error detail:', err.message);
      return initSqlite();
    }
    throw err;
  }
}

async function initSqlite() {
  isSqlite = true;
  const dbPath = path.join(__dirname, 'database.sqlite');
  const db = new sqlite3.Database(dbPath);

  // Wrapper para simular o comportamento do pg (async/await + { rows })
  pool = {
    query: (sql, params = []) => {
      // Pequena tradução de dialeto PG -> SQLite
      let sqliteSql = sql
        .replace(/\$\d+/g, '?')
        .replace(/SERIAL PRIMARY KEY/gi, 'INTEGER PRIMARY KEY AUTOINCREMENT')
        .replace(/RETURNING \*/gi, '');

      return new Promise((resolve, reject) => {
        const cmd = sqliteSql.trim().toUpperCase();
        
        if (cmd.startsWith('SELECT')) {
          db.all(sqliteSql, params, (err, rows) => {
            if (err) reject(err);
            else resolve({ rows });
          });
        } else if (cmd.startsWith('INSERT') && sql.toUpperCase().includes('RETURNING')) {
          db.run(sqliteSql, params, function(err) {
            if (err) return reject(err);
            const lastID = this.lastID;
            // Tenta extrair o nome da tabela para buscar o registro inserido
            const tableMatch = sql.match(/INSERT INTO (\w+)/i);
            const tableName = tableMatch ? tableMatch[1] : null;
            
            if (tableName) {
              db.get(`SELECT * FROM ${tableName} WHERE id = ?`, [lastID], (err, row) => {
                if (err) reject(err);
                else resolve({ rows: [row] });
              });
            } else {
              resolve({ rows: [{ id: lastID }] });
            }
          });
        } else {
          db.run(sqliteSql, params, function(err) {
            if (err) reject(err);
            else resolve({ rows: [], lastID: this.lastID, changes: this.changes });
          });
        }
      });
    },
    connect: async () => ({
      query: pool.query,
      release: () => {}
    })
  };

  console.log('📂 Using SQLite database at:', dbPath);
  await runMigrations(pool);
  return pool;
}

async function runMigrations(db) {
  const queries = [
    `CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT,
      avatar TEXT,
      plan TEXT DEFAULT 'free',
      role TEXT DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      image TEXT DEFAULT NULL,
      model_3d TEXT DEFAULT NULL,
      material_type TEXT DEFAULT 'PLA',
      material_description TEXT DEFAULT '',
      weight_g REAL DEFAULT 0,
      price_per_kg REAL DEFAULT 0,
      print_time_hours REAL DEFAULT 0,
      energy_cost_kwh REAL DEFAULT 0,
      packaging_cost REAL DEFAULT 0,
      failure_rate REAL DEFAULT 0,
      extra_costs REAL DEFAULT 0,
      marketplace TEXT DEFAULT 'shopee',
      category TEXT DEFAULT 'Decoração',
      markup_percent REAL DEFAULT 250,
      marketplace_fee REAL DEFAULT 14,
      total_cost REAL DEFAULT 0,
      suggested_price REAL DEFAULT 0,
      profit REAL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS sales (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER DEFAULT 1,
      sold_price REAL NOT NULL,
      sold_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )`
  ];

  for (let q of queries) {
    try {
      await db.query(q);
    } catch (e) {
      // Ignora erro se for apenas sobre dialect differences em constraints que já existem
      if (!e.message.includes('already exists')) {
        console.error('Migration error:', e.message, 'in query:', q);
      }
    }
  }

  // Auto-migration for new columns
  try {
    await db.query("ALTER TABLE products ADD COLUMN model_3d TEXT DEFAULT NULL");
  } catch(e) {
    // Ignore if column already exists
  }

  // Admin Initial Setup
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    try {
      const { rows } = await db.query('SELECT id FROM users WHERE email = $1', [adminEmail]);
      if (rows.length === 0) {
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await db.query(
          'INSERT INTO users (email, password, name, role) VALUES ($1, $2, $3, $4)',
          [adminEmail, hashedPassword, 'Administrador', 'admin']
        );
        console.log('👤 Initial admin user check/creation complete.');
      }
    } catch (e) {
      console.error('Error creating admin user:', e.message);
    }
  }
}

module.exports = { initDb, getDb: () => pool };

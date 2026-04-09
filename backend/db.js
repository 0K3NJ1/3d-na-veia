const { Pool } = require('pg');

let pool;

async function initDb() {
  if (pool) return pool;

  pool = new Pool({
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/3d_diario',
    // Em produção, normalmente exigimos SSL se tivermos DATABASE_URL (mas para evitar erro caso n tenha certificado, pode não usar rejectUnauthorized: false, e não quebrar localhost).
    ssl: process.env.NODE_ENV === 'production' && process.env.DATABASE_URL ? { rejectUnauthorized: false } : false,
  });

  const client = await pool.connect();
  try {
    // Tabela de Usuários com SERIAL (AutoIncrement do PG)
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT,
        avatar TEXT,
        plan TEXT DEFAULT 'free',
        role TEXT DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Administrador Default
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminEmail && adminPassword) {
      const { rows } = await client.query('SELECT id FROM users WHERE email = $1', [adminEmail]);

      if (rows.length === 0) {
        const bcrypt = require('bcryptjs');
        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await client.query(
          'INSERT INTO users (email, password, name, role) VALUES ($1, $2, $3, $4)',
          [adminEmail, hashedPassword, 'Administrador', 'admin']
        );
        console.log('✅ Admin user created successfully in PostgreSQL.');
      }
    } else if (process.env.NODE_ENV === 'production') {
      console.warn('⚠️ ADMIN_EMAIL e ADMIN_PASSWORD não configurados. Nenhum admin criado.');
    }

    // Tabela de Produtos
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        image TEXT DEFAULT NULL,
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
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabela de Vendas
    await client.query(`
      CREATE TABLE IF NOT EXISTS sales (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        quantity INTEGER DEFAULT 1,
        sold_price REAL NOT NULL,
        sold_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

  } finally {
    client.release();
  }

  return pool;
}

module.exports = { initDb, getDb: () => pool };

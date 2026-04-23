const { Pool } = require('pg');
require('dotenv').config();

// Tenta com o usuário 'postgres' em vez de 'postgres.igfantjdlphkreuabpij'
const pool = new Pool({
  connectionString: process.env.DATABASE_URL.replace('postgres.igfantjdlphkreuabpij', 'postgres'),
});

async function test() {
  try {
    const client = await pool.connect();
    console.log('Connected with simple postgres user!');
    const res = await client.query('SELECT NOW()');
    console.log(res.rows);
    client.release();
  } catch (err) {
    console.error('Connection error with simple postgres user:', err.message);
  } finally {
    await pool.end();
  }
}

test();

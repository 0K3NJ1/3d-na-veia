const bcrypt = require('bcryptjs');
const { getDb } = require('./db');

const SALT_ROUNDS = 10;

async function registerUser(email, password, name) {
    const db = getDb();

    // Check if email already exists
    const { rows: existingRows } = await db.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingRows.length > 0) {
        throw new Error('Não foi possível criar a conta. Tente novamente.');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    // Insert user and return
    const { rows } = await db.query(
        'INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING id, email, name, avatar, plan, role, created_at',
        [email, hashedPassword, name]
    );

    return rows[0];
}

async function loginUser(email, password) {
    const db = getDb();

    const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = rows[0];
    if (!user) {
        throw new Error('Email ou senha inválidos.');
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
        throw new Error('Email ou senha inválidos.');
    }

    // Return user without password
    const { password: _, ...safeUser } = user;
    return safeUser;
}

async function getUserById(id) {
    const db = getDb();
    const { rows } = await db.query('SELECT id, email, name, avatar, plan, role, created_at FROM users WHERE id = $1', [id]);
    return rows[0];
}

module.exports = { registerUser, loginUser, getUserById };

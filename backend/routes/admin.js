const express = require('express');
const router = express.Router();
const { getDb } = require('../db');
const { validateBody, validateParams, updateRoleSchema, idParamSchema } = require('../validation');

// List all users
router.get('/', async (req, res) => {
    try {
        const db = getDb();
        const { rows } = await db.query('SELECT id, email, name, avatar, plan, role, created_at FROM users');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update user role
router.put('/:id/role', validateParams(idParamSchema), validateBody(updateRoleSchema), async (req, res) => {
    try {
        const { id } = req.validatedParams;
        const { role } = req.validatedBody;

        const db = getDb();
        await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Delete user (cascade: remove sales and products first)
router.delete('/:id', validateParams(idParamSchema), async (req, res) => {
    try {
        const { id } = req.validatedParams;

        if (id === req.user.id) {
            return res.status(400).json({ error: 'Você não pode deletar a si mesmo.' });
        }

        const db = getDb();

        // Cascade delete: vendas, depois produtos, depois usuário
        await db.query('DELETE FROM sales WHERE user_id = $1', [id]);
        await db.query('DELETE FROM products WHERE user_id = $1', [id]);
        await db.query('DELETE FROM users WHERE id = $1', [id]);

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

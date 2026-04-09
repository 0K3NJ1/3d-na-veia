const express = require('express');
const router = express.Router();
const { getDb } = require('../db');
const { validateBody, validateParams, createSaleSchema, idParamSchema } = require('../validation');

// GET /api/sales — list all sales for user (with product info)
router.get('/', async (req, res) => {
    try {
        const db = getDb();
        const { rows } = await db.query(`
            SELECT
                s.id,
                s.product_id,
                s.quantity,
                s.sold_price,
                s.sold_at,
                p.name as product_name,
                p.suggested_price,
                p.material_type
            FROM sales s
            JOIN products p ON s.product_id = p.id
            WHERE s.user_id = $1
            ORDER BY s.sold_at DESC
        `, [req.user.id]);

        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/sales — register a sale
router.post('/', validateBody(createSaleSchema), async (req, res) => {
    try {
        const db = getDb();
        const { product_id, quantity, sold_price } = req.validatedBody;

        // Verify product belongs to user
        const { rows: productRows } = await db.query(
            'SELECT * FROM products WHERE id = $1 AND user_id = $2',
            [product_id, req.user.id]
        );

        if (productRows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }

        await db.query(
            'INSERT INTO sales (user_id, product_id, quantity, sold_price) VALUES ($1, $2, $3, $4)',
            [req.user.id, product_id, quantity, sold_price]
        );

        // Return the created sale with product info
        const { rows: newSaleRows } = await db.query(`
            SELECT
                s.id,
                s.product_id,
                s.quantity,
                s.sold_price,
                s.sold_at,
                p.name as product_name,
                p.suggested_price,
                p.material_type
            FROM sales s
            JOIN products p ON s.product_id = p.id
            WHERE s.user_id = $1
            ORDER BY s.id DESC
            LIMIT 1
        `, [req.user.id]);

        res.status(201).json(newSaleRows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/sales/:id
router.delete('/:id', validateParams(idParamSchema), async (req, res) => {
    try {
        const db = getDb();

        // Verify the sale belongs to the user first
        const { rows: saleRows } = await db.query(
            'SELECT id FROM sales WHERE id = $1 AND user_id = $2',
            [req.validatedParams.id, req.user.id]
        );

        if (saleRows.length === 0) {
            return res.status(404).json({ error: 'Venda não encontrada.' });
        }

        await db.query('DELETE FROM sales WHERE id = $1 AND user_id = $2', [req.validatedParams.id, req.user.id]);

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

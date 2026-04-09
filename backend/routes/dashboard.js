const express = require('express');
const router = express.Router();
const { getDb } = require('../db');

// GET /api/dashboard
router.get('/', async (req, res) => {
    try {
        const db = getDb();
        const userId = req.user.id;

        const { rows: countRows } = await db.query(
            'SELECT COUNT(*) as count FROM products WHERE user_id = $1',
            [userId]
        );
        const totalProdutos = countRows.length > 0 ? parseInt(countRows[0].count, 10) : 0;

        // Revenue from actual sales
        const { rows: salesAggRows } = await db.query(`
            SELECT
                COALESCE(SUM(sold_price * quantity), 0) as receitaTotal
            FROM sales WHERE user_id = $1
        `, [userId]);

        const receitaTotal = salesAggRows.length > 0 ? parseFloat(salesAggRows[0].receitatotal || 0) : 0;

        // Cost and profit from products (for margin calc)
        const { rows: prodAggRows } = await db.query(`
            SELECT
                COALESCE(SUM(suggested_price), 0) as sugTotal,
                COALESCE(SUM(profit), 0) as lucroTotal,
                COALESCE(SUM(total_cost), 0) as custoTotal
            FROM products WHERE user_id = $1
        `, [userId]);

        const prodAgg = prodAggRows[0];
        const sugTotal = parseFloat(prodAgg.sugtotal || 0);
        const lucroTotal = parseFloat(prodAgg.lucrototal || 0);

        const margemMedia = sugTotal > 0
            ? Math.round((lucroTotal / sugTotal) * 1000) / 10
            : 0;

        // Chart data from sales grouped by month
        // In PostgreSQL, TO_CHAR is useful or we can just extract similarly
        const { rows: chartData } = await db.query(`
            SELECT
                TO_CHAR(s.sold_at, 'YYYY-MM') as month,
                SUM(s.sold_price * s.quantity) as faturamento,
                SUM((s.sold_price - p.total_cost) * s.quantity) as lucro,
                SUM(p.total_cost * s.quantity) as custo
            FROM sales s
            JOIN products p ON s.product_id = p.id
            WHERE s.user_id = $1
            GROUP BY TO_CHAR(s.sold_at, 'YYYY-MM')
            ORDER BY month ASC
            LIMIT 12
        `, [userId]);

        const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
            'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

        const formattedChart = chartData.map(row => {
            const parts = row.month ? row.month.split('-') : [];
            const monthIdx = parts.length > 1 ? parseInt(parts[1]) - 1 : 0;
            const year = parts.length > 0 ? parts[0].slice(2) : '00';
            return {
                date: `${monthNames[monthIdx]}/${year}`,
                faturamento: Math.round((parseFloat(row.faturamento) || 0) * 100) / 100,
                lucro: Math.round((parseFloat(row.lucro) || 0) * 100) / 100,
                custo: Math.round((parseFloat(row.custo) || 0) * 100) / 100
            };
        });

        const finalChart = formattedChart.length > 0 ? formattedChart : [
            { date: 'Jan', faturamento: 0, lucro: 0, custo: 0 },
            { date: 'Fev', faturamento: 0, lucro: 0, custo: 0 },
            { date: 'Mar', faturamento: 0, lucro: 0, custo: 0 }
        ];

        res.json({
            receitaTotal: Math.round(receitaTotal * 100) / 100,
            margemMedia,
            totalProdutos,
            chartData: finalChart
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

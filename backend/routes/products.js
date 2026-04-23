const express = require('express');
const router = express.Router();
const { getDb } = require('../db');
const { uploadFile } = require('../storage');
const { validateBody, validateParams, createProductSchema, updateProductSchema, idParamSchema } = require('../validation');
const multer = require('multer');

// Multer em memória — o arquivo vai direto para Supabase Storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024 }, // Limite de 50MB p/ STLs
    fileFilter: (req, file, cb) => {
        if (file.originalname.toLowerCase().match(/\.(stl|obj)$/)) {
            cb(null, true);
        } else {
            cb(new Error('Apenas arquivos .stl e .obj são suportados.'));
        }
    }
});

const round2 = (v) => Math.round(v * 100) / 100;

function calcularPreco({
    weight_g, price_per_kg, print_time_hours, energy_cost_kwh,
    packaging_cost, failure_rate, extra_costs, markup_percent, marketplace_fee
}) {
    const PRINTER_WATTAGE = 150;

    const custoMaterial = (price_per_kg / 1000) * weight_g;
    const custoEnergia = (PRINTER_WATTAGE / 1000) * print_time_hours * energy_cost_kwh;
    const custoBase = custoMaterial + custoEnergia + packaging_cost + extra_costs;
    const custoComFalha = custoBase * (1 + failure_rate / 100);
    const custoTotal = custoComFalha;
    const precoComMarkup = custoTotal * (1 + markup_percent / 100);
    const precoFinal = precoComMarkup / (1 - marketplace_fee / 100);
    const lucro = precoFinal - custoTotal;

    return {
        custoMaterial: round2(custoMaterial),
        custoEnergia: round2(custoEnergia),
        custoTotal: round2(custoTotal),
        precoSugerido: round2(precoFinal),
        lucro: round2(lucro)
    };
}

// GET /api/products
router.get('/', async (req, res) => {
    try {
        const db = getDb();
        const { rows } = await db.query(
            'SELECT * FROM products WHERE user_id = $1 ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /api/products/:id
router.get('/:id', validateParams(idParamSchema), async (req, res) => {
    try {
        const db = getDb();
        const { rows } = await db.query(
            'SELECT * FROM products WHERE id = $1 AND user_id = $2',
            [req.validatedParams.id, req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST /api/products/upload-3d — Upload para Supabase Storage
router.post('/upload-3d', upload.single('modelFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Nenhum arquivo enviado ou formato inválido.' });
        }
        const publicUrl = await uploadFile(req.file.buffer, req.file.originalname);
        res.json({ url: publicUrl });
    } catch (err) {
        console.error('Erro no upload 3D:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// POST /api/products
router.post('/', validateBody(createProductSchema), async (req, res) => {
    try {
        const db = getDb();
        const {
            name, image, model_3d, material_type, material_description,
            weight_g, price_per_kg, print_time_hours,
            energy_cost_kwh, packaging_cost, failure_rate, extra_costs,
            marketplace, category, markup_percent, marketplace_fee
        } = req.validatedBody;

        const calc = calcularPreco({
            weight_g, price_per_kg, print_time_hours, energy_cost_kwh,
            packaging_cost, failure_rate, extra_costs, markup_percent, marketplace_fee
        });

        const { rows } = await db.query(`
            INSERT INTO products (
                user_id, name, image, model_3d, material_type, material_description,
                weight_g, price_per_kg, print_time_hours,
                energy_cost_kwh, packaging_cost, failure_rate, extra_costs,
                marketplace, category, markup_percent, marketplace_fee,
                total_cost, suggested_price, profit
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
            ) RETURNING *
        `, [
            req.user.id, name.trim(), image, model_3d, material_type, material_description,
            weight_g, price_per_kg, print_time_hours,
            energy_cost_kwh, packaging_cost, failure_rate, extra_costs,
            marketplace, category, markup_percent, marketplace_fee,
            calc.custoTotal, calc.precoSugerido, calc.lucro
        ]);

        res.status(201).json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT /api/products/:id — update a product
router.put('/:id', validateParams(idParamSchema), async (req, res) => {
    try {
        const db = getDb();
        const { rows: existingRows } = await db.query(
            'SELECT * FROM products WHERE id = $1 AND user_id = $2',
            [req.validatedParams.id, req.user.id]
        );

        if (existingRows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        const existing = existingRows[0];

        // Merge existing values as defaults for partial update
        const merged = {
            name: req.body.name ?? existing.name,
            image: req.body.image !== undefined ? req.body.image : existing.image,
            model_3d: req.body.model_3d !== undefined ? req.body.model_3d : existing.model_3d,
            material_type: req.body.material_type ?? existing.material_type,
            material_description: req.body.material_description ?? existing.material_description,
            weight_g: req.body.weight_g !== undefined ? req.body.weight_g : parseFloat(existing.weight_g),
            price_per_kg: req.body.price_per_kg !== undefined ? req.body.price_per_kg : parseFloat(existing.price_per_kg),
            print_time_hours: req.body.print_time_hours !== undefined ? req.body.print_time_hours : parseFloat(existing.print_time_hours),
            energy_cost_kwh: req.body.energy_cost_kwh !== undefined ? req.body.energy_cost_kwh : parseFloat(existing.energy_cost_kwh),
            packaging_cost: req.body.packaging_cost !== undefined ? req.body.packaging_cost : parseFloat(existing.packaging_cost),
            failure_rate: req.body.failure_rate !== undefined ? req.body.failure_rate : parseFloat(existing.failure_rate),
            extra_costs: req.body.extra_costs !== undefined ? req.body.extra_costs : parseFloat(existing.extra_costs),
            marketplace: req.body.marketplace ?? existing.marketplace,
            category: req.body.category ?? existing.category,
            markup_percent: req.body.markup_percent !== undefined ? req.body.markup_percent : parseFloat(existing.markup_percent),
            marketplace_fee: req.body.marketplace_fee !== undefined ? req.body.marketplace_fee : parseFloat(existing.marketplace_fee),
        };

        const parseResult = updateProductSchema.safeParse(merged);
        if (!parseResult.success) {
            return res.status(400).json({ error: parseResult.error.errors[0].message });
        }

        const {
            name, image, model_3d, material_type, material_description,
            weight_g, price_per_kg, print_time_hours,
            energy_cost_kwh, packaging_cost, failure_rate, extra_costs,
            marketplace, category, markup_percent, marketplace_fee
        } = parseResult.data;

        const calc = calcularPreco({
            weight_g, price_per_kg, print_time_hours, energy_cost_kwh,
            packaging_cost, failure_rate, extra_costs, markup_percent, marketplace_fee
        });

        const { rows } = await db.query(`
            UPDATE products SET
                name = $1, image = $2, model_3d = $3, material_type = $4, material_description = $5,
                weight_g = $6, price_per_kg = $7, print_time_hours = $8,
                energy_cost_kwh = $9, packaging_cost = $10, failure_rate = $11, extra_costs = $12,
                marketplace = $13, category = $14, markup_percent = $15, marketplace_fee = $16,
                total_cost = $17, suggested_price = $18, profit = $19
            WHERE id = $20 AND user_id = $21
            RETURNING *
        `, [
            name.trim(), image, model_3d, material_type, material_description,
            weight_g, price_per_kg, print_time_hours,
            energy_cost_kwh, packaging_cost, failure_rate, extra_costs,
            marketplace, category, markup_percent, marketplace_fee,
            calc.custoTotal, calc.precoSugerido, calc.lucro,
            req.validatedParams.id, req.user.id
        ]);

        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE /api/products/:id
router.delete('/:id', validateParams(idParamSchema), async (req, res) => {
    try {
        const db = getDb();
        const { rows } = await db.query(
            'SELECT id FROM products WHERE id = $1 AND user_id = $2',
            [req.validatedParams.id, req.user.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Produto não encontrado.' });
        }

        // Deletar vendas associadas primeiro
        await db.query('DELETE FROM sales WHERE product_id = $1 AND user_id = $2', [req.validatedParams.id, req.user.id]);

        // Deletar o produto
        await db.query('DELETE FROM products WHERE id = $1 AND user_id = $2', [req.validatedParams.id, req.user.id]);

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;

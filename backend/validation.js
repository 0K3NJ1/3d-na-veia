const { z } = require('zod');

// --- Auth ---
const loginSchema = z.object({
    email: z.string().email('Email inválido.').max(255),
    password: z.string().min(1, 'Senha é obrigatória.').max(128),
});

const registerSchema = z.object({
    email: z.string().email('Email inválido.').max(255),
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.').max(128),
    name: z.string().max(100).optional().default(''),
});

// --- Products ---
const createProductSchema = z.object({
    name: z.string().min(1, 'Nome do produto é obrigatório.').max(200),
    image: z.string()
        .regex(/^data:image\/(png|jpeg|webp|jpg|gif);base64,/, 'Formato de imagem inválido.')
        .max(700000, 'Imagem deve ter no máximo ~500KB.')
        .nullable()
        .optional()
        .default(null),
    model_3d: z.string().max(2000, 'URL do modelo muito grande.').nullable().optional().default(null),
    material_type: z.string().max(50).optional().default('PLA'),
    material_description: z.string().max(500).optional().default(''),
    weight_g: z.number().nonnegative('Peso não pode ser negativo.').max(100000).optional().default(0),
    price_per_kg: z.number().nonnegative().max(100000).optional().default(0),
    print_time_hours: z.number().nonnegative().max(10000).optional().default(0),
    energy_cost_kwh: z.number().nonnegative().max(100).optional().default(0),
    packaging_cost: z.number().nonnegative().max(10000).optional().default(0),
    failure_rate: z.number().min(0).max(99, 'Taxa de falha deve ser entre 0-99%.').optional().default(0),
    extra_costs: z.number().nonnegative().max(100000).optional().default(0),
    marketplace: z.string().max(50).optional().default('shopee'),
    category: z.string().max(100).optional().default('Decoração'),
    markup_percent: z.number().min(0).max(10000).optional().default(250),
    marketplace_fee: z.number().min(0).max(99, 'Taxa do marketplace deve ser entre 0-99%.').optional().default(14),
});

const updateProductSchema = createProductSchema.partial().extend({
    name: z.string().min(1, 'Nome do produto é obrigatório.').max(200),
});

// --- Sales ---
const createSaleSchema = z.object({
    product_id: z.number().int().positive('product_id é obrigatório.'),
    quantity: z.number().int().positive().max(100000).optional().default(1),
    sold_price: z.number().positive('sold_price deve ser positivo.').max(1000000),
});

// --- Calculator ---
const calculatorSchema = z.object({
    weight_g: z.number().nonnegative().max(100000).optional().default(0),
    price_per_kg: z.number().nonnegative().max(100000).optional().default(0),
    print_time_hours: z.number().nonnegative().max(10000).optional().default(0),
    energy_cost_kwh: z.number().nonnegative().max(100).optional().default(0),
    packaging_cost: z.number().nonnegative().max(10000).optional().default(0),
    failure_rate: z.number().min(0).max(99).optional().default(0),
    extra_costs: z.number().nonnegative().max(100000).optional().default(0),
    markup_percent: z.number().min(0).max(10000).optional().default(250),
    marketplace_fee: z.number().min(0).max(99).optional().default(14),
});

// --- Admin ---
const updateRoleSchema = z.object({
    role: z.enum(['admin', 'user'], { errorMap: () => ({ message: 'Role inválida.' }) }),
});

// --- Shared ---
const idParamSchema = z.object({
    id: z.string().regex(/^\d+$/, 'ID deve ser um número inteiro.').transform(Number),
});

/**
 * Middleware factory para validar body com Zod
 */
function validateBody(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            const firstError = result.error.errors[0];
            return res.status(400).json({ error: firstError.message });
        }
        req.validatedBody = result.data;
        next();
    };
}

/**
 * Middleware factory para validar params com Zod
 */
function validateParams(schema) {
    return (req, res, next) => {
        const result = schema.safeParse(req.params);
        if (!result.success) {
            const firstError = result.error.errors[0];
            return res.status(400).json({ error: firstError.message });
        }
        req.validatedParams = result.data;
        next();
    };
}

module.exports = {
    loginSchema,
    registerSchema,
    createProductSchema,
    updateProductSchema,
    createSaleSchema,
    calculatorSchema,
    updateRoleSchema,
    idParamSchema,
    validateBody,
    validateParams,
};

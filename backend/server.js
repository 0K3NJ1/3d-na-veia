require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initDb } = require('./db');
const { initStorage } = require('./storage');
const { registerUser, loginUser, getUserById } = require('./auth');
const { validateBody, loginSchema, registerSchema } = require('./validation');

const app = express();
const PORT = process.env.PORT || 3001;

// Trust proxy (Render, Railway, etc.)
app.set('trust proxy', 1);

// Middleware
app.use(helmet());

// CORS dinâmico — aceita localhost em dev e FRONTEND_URL em produção
const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
    origin: function (origin, callback) {
        // Permitir requests sem origin (mobile apps, curl, etc)
        if (!origin) return callback(null, true);
        if (allowedOrigins.some(allowed => origin.startsWith(allowed))) {
            return callback(null, true);
        }
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

app.use(express.json({ limit: '1mb' }));

// Servir a pasta uploads para que o R3F consiga carregar o .stl
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret || sessionSecret === 'uma_string_aleatoria_segura_aqui') {
    if (process.env.NODE_ENV === 'production') {
        console.error('❌ SESSION_SECRET não configurado ou é placeholder. Defina uma chave segura.');
        process.exit(1);
    }
    console.warn('⚠️ Usando SESSION_SECRET de desenvolvimento. Não use em produção!');
}

app.use(session({
    secret: sessionSecret || 'dev-only-insecure-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production', // true se estiver usando HTTPS
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax' // Necessário para CORS com credenciais
    }
}));


// Auth middleware
const requireAuth = async (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });

    try {
        const user = await getUserById(req.session.userId);
        if (!user) return res.status(401).json({ error: 'Unauthorized' });

        req.user = user;
        next();
    } catch (e) {
        return res.status(500).json({ error: 'Database error' });
    }
};

const requireAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ error: 'Access denied. Admin only.' });
    }
};

async function startServer() {
    await initDb();
    await initStorage();

    // Rate limiting para rotas de autenticação
    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutos
        max: 10, // máximo 10 tentativas por janela
        message: { error: 'Muitas tentativas. Tente novamente em 15 minutos.' },
        standardHeaders: true,
        legacyHeaders: false,
    });

    // Auth routes
    app.post('/auth/register', authLimiter, validateBody(registerSchema), async (req, res) => {
        try {
            const { email, password, name } = req.validatedBody;

            const user = await registerUser(email.toLowerCase().trim(), password, name);
            req.session.userId = user.id;
            res.status(201).json(user);
        } catch (err) {
            res.status(400).json({ error: err.message });
        }
    });

    app.post('/auth/login', authLimiter, validateBody(loginSchema), async (req, res) => {
        try {
            const { email, password } = req.validatedBody;

            const user = await loginUser(email.toLowerCase().trim(), password);
            req.session.userId = user.id;
            res.json(user);
        } catch (err) {
            res.status(401).json({ error: err.message });
        }
    });

    app.get('/auth/me', async (req, res) => {
        if (!req.session.userId) return res.status(401).json({ error: 'Not authenticated' });

        try {
            const user = await getUserById(req.session.userId);
            if (!user) return res.status(401).json({ error: 'Not authenticated' });
            res.json(user);
        } catch (e) {
            res.status(500).json({ error: 'Database error' });
        }
    });

    app.post('/auth/logout', (req, res) => {
        req.session.destroy(() => {
            res.json({ success: true });
        });
    });

    // API routes (protected)
    const productsRouter = require('./routes/products');
    const dashboardRouter = require('./routes/dashboard');
    const calculatorRouter = require('./routes/calculator');
    const salesRouter = require('./routes/sales');
    const adminRouter = require('./routes/admin');

    app.use('/api/products', requireAuth, productsRouter);
    app.use('/api/dashboard', requireAuth, dashboardRouter);
    app.use('/api/calculator', requireAuth, calculatorRouter);
    app.use('/api/sales', requireAuth, salesRouter);
    app.use('/api/admin', requireAuth, requireAdmin, adminRouter);

    // Health check
    app.get('/api/health', (req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`🚀 3D NA VEIA backend running on http://0.0.0.0:${PORT}`);
    });
}

startServer().catch(err => {
    console.error('Failed to start server:', err);
    process.exit(1);
});

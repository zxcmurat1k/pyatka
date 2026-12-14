require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const db = require('./db/database');
const { sendCodeEmail } = require('./utils/mailer');

const MAX_USERS = 50;
const REGISTRATION_LIMIT_ERROR = 'Регистрация временно закрыта: достигнут лимит участников тестирования (50 человек).';

const app = express();
const isProd = process.env.NODE_ENV === 'production';
if (isProd) app.set('trust proxy', 1);
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));

const globalLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Слишком много запросов. Подождите минуту и попробуйте снова.'
});

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Слишком много попыток. Повторите через 15 минут.'
});

app.use(globalLimiter);
app.use(['/login', '/register', '/register/verify', '/forgot-password', '/forgot-password/verify', '/contacts'], (req, res, next) => {
    if (req.method === 'POST') return authLimiter(req, res, next);
    next();
});

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));
app.use('/images', express.static(path.join(__dirname, 'public/images'), { maxAge: '7d', etag: true }));
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads'), { maxAge: '7d', etag: true }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', etag: true }));

const sessionSecret = process.env.SESSION_SECRET || (isProd
    ? (() => { throw new Error('SESSION_SECRET is required in production'); })()
    : crypto.randomBytes(32).toString('hex'));

db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expire INTEGER NOT NULL
    )
`);
const sessionColumns = db.prepare('PRAGMA table_info(sessions)').all().map((column) => column.name);
const sessionExpireColumn = sessionColumns.includes('expire') ? 'expire' : 'expires_at';

class SqliteSessionStore extends session.Store {
    constructor() {
        super();
        this.deleteExpired = db.prepare(`DELETE FROM sessions WHERE ${sessionExpireColumn} <= ?`);
        this.getSession = db.prepare(`SELECT sess, ${sessionExpireColumn} AS expire FROM sessions WHERE sid = ?`);
        this.setSession = db.prepare(`
            INSERT INTO sessions (sid, sess, ${sessionExpireColumn}) VALUES (?, ?, ?)
            ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, ${sessionExpireColumn} = excluded.${sessionExpireColumn}
        `);
        this.destroySession = db.prepare('DELETE FROM sessions WHERE sid = ?');
        this.deleteExpired.run(Date.now());
        this.cleanupTimer = setInterval(() => this.deleteExpired.run(Date.now()), 15 * 60 * 1000);
        this.cleanupTimer.unref();
    }

    get(sid, callback) {
        try {
            const row = this.getSession.get(sid);
            if (!row || row.expire <= Date.now()) {
                if (row) this.destroySession.run(sid);
                return callback(null, null);
            }
            callback(null, JSON.parse(row.sess));
        } catch (error) {
            callback(error);
        }
    }

    set(sid, sess, callback) {
        try {
            const maxAge = sess.cookie && typeof sess.cookie.maxAge === 'number'
                ? sess.cookie.maxAge
                : 7 * 24 * 60 * 60 * 1000;
            this.setSession.run(sid, JSON.stringify(sess), Date.now() + maxAge);
            callback && callback(null);
        } catch (error) {
            callback && callback(error);
        }
    }

    destroy(sid, callback) {
        try {
            this.destroySession.run(sid);
            callback && callback(null);
        } catch (error) {
            callback && callback(error);
        }
    }

    touch(sid, sess, callback) {
        this.set(sid, sess, callback);
    }
}

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 24 * 7;
app.use(session({
    secret: sessionSecret,
    store: new SqliteSessionStore(),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: SESSION_MAX_AGE_MS
    }
}));

app.use((req, res, next) => {
    if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    res.locals.csrfToken = req.session.csrfToken;
    res.locals.user = req.session.user || null;
    res.locals.cartCount = req.session.cart ? req.session.cart.length : 0;
    res.locals.appName = 'HornyHo';
    const { total } = db.prepare('SELECT COUNT(*) AS total FROM users').get();
    res.locals.registrationClosed = total >= MAX_USERS;
    res.locals.categories = db.prepare('SELECT * FROM categories').all();
    const p = req.path;
    res.locals.currentPage =
        p === '/' ? 'index' :
        (p.startsWith('/catalog') || p.startsWith('/mods')) ? 'catalog' :
        p.startsWith('/modpack') ? 'builder' :
        p.startsWith('/contacts') ? 'contacts' :
        p.startsWith('/admin') ? 'admin' :
        p.startsWith('/profile') ? 'profile' :
        (p.startsWith('/login') || p.startsWith('/register') || p.startsWith('/forgot-password')) ? 'login' : '';
    next();
});

const checkCsrf = (req, res, next) => {
    if (req.method === 'POST' && req.body._csrf !== req.session.csrfToken) {
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(403).send('CSRF Token Mismatch');
    }
    next();
};

app.use((req, res, next) => {
    if (req.method === 'POST' && (!req.headers['content-type'] || !req.headers['content-type'].startsWith('multipart/form-data'))) {
        return checkCsrf(req, res, next);
    }
    next();
});

const requireAuth = (req, res, next) => req.session.user ? next() : res.redirect('/login');
const requireAdmin = (req, res, next) => (req.session.user && req.session.user.role === 'admin') ? next() : res.status(403).send('Forbidden');

const upload = multer({
    storage: multer.diskStorage({
        destination: path.join(__dirname, 'public/uploads'),
        filename: (req, file, cb) => {
            const safeExt = {
                'image/jpeg': '.jpg',
                'image/png': '.png',
                'image/webp': '.webp'
            }[file.mimetype];
            cb(null, `${Date.now()}-${Math.round(Math.random() * 1E9)}${safeExt || '.img'}`);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
        const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (allowedExtensions.includes(path.extname(file.originalname).toLowerCase())
            && allowedMimeTypes.includes(file.mimetype)) return cb(null, true);
        cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
    }
});

const isValidImageMagicBytes = (filePath) => {
    let fd;
    try {
        fd = fs.openSync(filePath, 'r');
        const signature = Buffer.alloc(12);
        const bytesRead = fs.readSync(fd, signature, 0, signature.length, 0);
        return (bytesRead >= 3 && signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff)
            || (bytesRead >= 4 && signature[0] === 0x89 && signature[1] === 0x50 && signature[2] === 0x4e && signature[3] === 0x47)
            || (bytesRead >= 12
                && signature.subarray(0, 4).toString('ascii') === 'RIFF'
                && signature.subarray(8, 12).toString('ascii') === 'WEBP');
    } catch (error) {
        return false;
    } finally {
        if (fd !== undefined) fs.closeSync(fd);
    }
};

const validateUploadedImage = (req, res, next) => {
    if (!req.file) return next();
    if (!isValidImageMagicBytes(req.file.path)) {
        fs.unlinkSync(req.file.path);
        req.file = null;
        return res.status(400).render('error', { msg: 'Недопустимый формат изображения' });
    }
    next();
};

// --- PUBLIC ROUTES ---
const GAME_TITLE_ALIASES = {
    'skyrim-se': ['The Elder Scrolls V: Skyrim SE']
};
const GAME_CATALOG_SELECT = (nsfwFilter = '') => `
    SELECT games.*,
           COUNT(mods.id) AS mods_count,
           COALESCE(SUM(mods.downloads_count), 0) AS total_downloads
    FROM games
    LEFT JOIN mods ON mods.is_available = 1 AND (
        mods.game_title = games.name
        OR (games.slug = 'skyrim-se' AND mods.game_title = 'The Elder Scrolls V: Skyrim SE')
    )${nsfwFilter}
`;
const parseGameGenres = (game) => ({ ...game, genres: JSON.parse(game.genres || '[]') });
const getGameTitles = (game) => [game.name, ...(GAME_TITLE_ALIASES[game.slug] || [])];

app.post('/nsfw/confirm', (req, res) => {
    req.session.nsfwConfirmed = true;
    const redirect = String(req.body.redirect || '');
    let safeRedirect = '/catalog';
    try {
        if (redirect.startsWith('/') && new URL(redirect, 'http://localhost').origin === 'http://localhost') {
            safeRedirect = redirect;
        }
    } catch (error) {
        safeRedirect = '/catalog';
    }
    res.redirect(safeRedirect);
});

app.get('/', (req, res) => {
    const popularMods = db.prepare(`
        SELECT mods.*, categories.name AS cat_name, games.slug AS game_slug
        FROM mods
        LEFT JOIN categories ON mods.category_id = categories.id
        LEFT JOIN games ON games.name = mods.game_title
            OR (games.slug = 'skyrim-se' AND mods.game_title = 'The Elder Scrolls V: Skyrim SE')
        WHERE mods.is_available = 1 AND mods.is_nsfw = 0
        ORDER BY mods.downloads_count DESC
        LIMIT 6
    `).all();
    res.render('index', { popularMods, sent: req.query.sent === '1' });
});

app.get('/catalog', (req, res) => {
    if (typeof req.query.game === 'string' && req.query.game.trim()) {
        const requestedName = req.query.game.trim();
        const canonicalName = requestedName.toLowerCase() === 'the elder scrolls v: skyrim se'
            ? 'Skyrim SE'
            : requestedName;
        const game = db.prepare('SELECT slug FROM games WHERE LOWER(name) = LOWER(?)').get(canonicalName);
        if (!game) return res.status(404).render('error', { msg: '404 - Игра не найдена' });

        const queryParams = new URLSearchParams();
        for (const key of ['q', 'sub', 'category', 'version', 'nsfw', 'sort']) {
            if (typeof req.query[key] === 'string' && req.query[key]) {
                queryParams.set(key, req.query[key]);
            }
        }
        const suffix = queryParams.toString();
        return res.redirect(`/catalog/${game.slug}${suffix ? `?${suffix}` : ''}`);
    }

    const orderBy = {
        recommended: 'mods_count DESC, total_downloads DESC, games.is_new DESC, games.name COLLATE NOCASE ASC',
        downloads: 'total_downloads DESC, games.name COLLATE NOCASE ASC',
        mods: 'mods_count DESC, total_downloads DESC, games.name COLLATE NOCASE ASC',
        alpha: 'games.name COLLATE NOCASE ASC'
    };
    const sort = typeof req.query.sort === 'string' && orderBy[req.query.sort] ? req.query.sort : 'recommended';
    const catalogNsfw = req.query.nsfw === '0' || req.query.nsfw === '1' ? req.query.nsfw : '';
    const catalogNsfwFilter = catalogNsfw
        ? ` AND mods.is_nsfw = ${Number(catalogNsfw)}`
        : '';
    const games = db.prepare(`
        ${GAME_CATALOG_SELECT(catalogNsfwFilter)}
        GROUP BY games.id
        ORDER BY ${orderBy[sort]}
        LIMIT 50
    `).all().map(game => ({
        ...parseGameGenres(game),
        downloads_count: game.total_downloads
    }));
    const subcategoryNsfwFilter = catalogNsfw
        ? ` AND COALESCE(mods.is_nsfw, 0) = ${Number(catalogNsfw)}`
        : '';
    const subcategoryRows = db.prepare(`
        SELECT subcategories.game_id, subcategories.slug, subcategories.name, subcategories.sort_order,
               COUNT(mods.id) AS mods_count
        FROM game_subcategories AS subcategories
        JOIN games ON games.id = subcategories.game_id
        LEFT JOIN mods ON mods.is_available = 1 AND (
            mods.game_title = games.name
            OR (games.slug = 'skyrim-se' AND mods.game_title = 'The Elder Scrolls V: Skyrim SE')
        ) AND (subcategories.slug = 'all' OR COALESCE(mods.subcategory_slug, 'all') = subcategories.slug)
        ${subcategoryNsfwFilter}
        GROUP BY subcategories.id
        ORDER BY subcategories.sort_order, subcategories.name COLLATE NOCASE
    `).all();
    const subcategoriesByGame = new Map();
    for (const subcategory of subcategoryRows) {
        const gameSubcategories = subcategoriesByGame.get(subcategory.game_id) || [];
        gameSubcategories.push(subcategory);
        subcategoriesByGame.set(subcategory.game_id, gameSubcategories);
    }
    for (const game of games) {
        game.subcategories = subcategoriesByGame.get(game.id) || [];
    }
    const genres = [...new Set(games.flatMap(game => game.genres))].sort((a, b) => a.localeCompare(b, 'ru'));
    const search = typeof req.query.q === 'string' ? req.query.q.trim().toLocaleLowerCase('ru') : '';
    const selectedGenre = typeof req.query.genre === 'string' ? req.query.genre : '';
    const filteredGames = games.filter(game => {
        const matchesSearch = !search || `${game.name} ${game.genres.join(' ')}`.toLocaleLowerCase('ru').includes(search);
        return matchesSearch && (!selectedGenre || game.genres.includes(selectedGenre));
    });

    const COVER_EXTS = ['.webp', '.png', '.jpg', '.jpeg'];
    const toSnakeCase = (str) => String(str || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

    const findGameCover = (folder, key, fallback) => {
        if (key) {
            const dir = path.join(__dirname, 'public', 'images', 'games', folder);
            for (const ext of COVER_EXTS) {
                if (fs.existsSync(path.join(dir, `${key}${ext}`))) {
                    return `/images/games/${folder}/${key}${ext}`;
                }
            }
        }
        return fallback || '';
    };

    const gamesWithCovers = filteredGames.map(game => {
        const key = toSnakeCase(game.slug || game.name);
        return {
            ...game,
            vertical_cover_url: findGameCover('vertical', key, game.cover_url),
            tile_cover_url: findGameCover('tiles', key, game.cover_url)
        };
    });

    res.render('catalog', { games: gamesWithCovers, genres, query: req.query, selectedGenre, sort });
});

app.get('/catalog/:gameSlug', (req, res) => {
    const gameRow = db.prepare(`
        ${GAME_CATALOG_SELECT()}
        WHERE games.slug = ?
        GROUP BY games.id
    `).get(req.params.gameSlug);
    if (!gameRow) return res.status(404).render('error', { msg: '404 - Игра не найдена' });

    const game = {
        ...parseGameGenres(gameRow),
        downloads_count: gameRow.total_downloads
    };
    const gameTitles = getGameTitles(game);
    const placeholders = gameTitles.map(() => '?').join(', ');
    const subcategories = db.prepare(`
        SELECT subcategories.id, subcategories.slug, subcategories.name, subcategories.sort_order,
               COUNT(mods.id) AS mods_count
        FROM game_subcategories AS subcategories
        LEFT JOIN mods ON mods.is_available = 1
            AND mods.game_title IN (${placeholders})
            AND (subcategories.slug = 'all' OR COALESCE(mods.subcategory_slug, 'all') = subcategories.slug)
        WHERE subcategories.game_id = ?
        GROUP BY subcategories.id
        ORDER BY subcategories.sort_order, subcategories.name COLLATE NOCASE
    `).all(...gameTitles, game.id);
    const requestedSubcategory = typeof req.query.sub === 'string' ? req.query.sub : 'all';
    const selectedSubcategory = subcategories.some(item => item.slug === requestedSubcategory)
        ? requestedSubcategory
        : 'all';
    const conditions = [
        `mods.is_available = 1`,
        `mods.game_title IN (${placeholders})`
    ];
    const params = [...gameTitles];

    if (selectedSubcategory !== 'all') {
        conditions.push(`COALESCE(mods.subcategory_slug, 'all') = ?`);
        params.push(selectedSubcategory);
    }
    if (typeof req.query.q === 'string' && req.query.q.trim()) {
        conditions.push(`(mods.title LIKE ? OR mods.description LIKE ?)`);
        params.push(`%${req.query.q.trim()}%`, `%${req.query.q.trim()}%`);
    }
    if (typeof req.query.category === 'string' && req.query.category) {
        conditions.push(`categories.slug = ?`);
        params.push(req.query.category);
    }
    if (typeof req.query.version === 'string' && req.query.version) {
        conditions.push(`mods.game_version = ?`);
        params.push(req.query.version);
    }
    if (req.query.nsfw === '0' || req.query.nsfw === '1') {
        conditions.push(`mods.is_nsfw = ?`);
        params.push(Number(req.query.nsfw));
    }

    const modOrderBy = {
        recommended: 'mods.downloads_count DESC, mods.created_at DESC',
        downloads: 'mods.downloads_count DESC, mods.created_at DESC',
        newest: 'mods.created_at DESC',
        size: 'mods.file_size_mb ASC, mods.title COLLATE NOCASE ASC',
        alpha: 'mods.title COLLATE NOCASE ASC'
    };
    const sort = typeof req.query.sort === 'string' && modOrderBy[req.query.sort]
        ? req.query.sort
        : 'recommended';
    const mods = db.prepare(`
        SELECT mods.*, categories.name AS cat_name, categories.slug AS cat_slug,
               subcategories.name AS subcategory_name
        FROM mods
        LEFT JOIN categories ON mods.category_id = categories.id
        LEFT JOIN game_subcategories AS subcategories
            ON subcategories.game_id = ? AND subcategories.slug = COALESCE(mods.subcategory_slug, 'all')
        WHERE ${conditions.join(' AND ')}
        ORDER BY ${modOrderBy[sort]}
    `).all(game.id, ...params);

    res.render('game_mods', {
        game,
        mods,
        subcategories,
        selectedSubcategory,
        categories: res.locals.categories,
        query: req.query,
        sort
    });
});
app.get('/mods/:id', (req, res) => {
    const mod = db.prepare(`SELECT mods.*, categories.name as cat_name, categories.slug as cat_slug FROM mods LEFT JOIN categories ON mods.category_id = categories.id WHERE mods.id = ?`).get(req.params.id);
    if (!mod) return res.status(404).render('error', { msg: 'Mod not found' });
    if (mod.is_nsfw && !req.session.nsfwConfirmed) {
        const redirect = `/mods/${mod.id}`;
        return res.status(403).send(`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Подтверждение возраста</title><body style="font:16px sans-serif;max-width:36rem;margin:10vh auto;padding:2rem;background:#120422;color:#F7E6EC"><main><h1>Контент 18+</h1><p>Подтвердите, что вам исполнилось 18 лет, чтобы продолжить.</p><form action="/nsfw/confirm" method="POST"><input type="hidden" name="_csrf" value="${res.locals.csrfToken}"><input type="hidden" name="redirect" value="${redirect}"><button type="submit">Мне есть 18 лет</button></form><p><a href="/catalog" style="color:inherit">Вернуться в каталог</a></p></main></body></html>`);
    }
    const reviews = db.prepare(`SELECT reviews.*, users.name AS user_name FROM reviews JOIN users ON reviews.user_id = users.id WHERE mod_id = ? AND is_approved = 1`).all(mod.id);
    const relatedMods = db.prepare(`SELECT * FROM mods WHERE game_title = ? AND id != ? LIMIT 3`).all(mod.game_title, mod.id);
    const isFavorited = req.session.user
        ? !!db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND mod_id = ?').get(req.session.user.id, mod.id)
        : false;
    res.render('mod_details', { mod, reviews, relatedMods, isFavorited, reviewSubmitted: req.query.msg === 'ReviewSubmitted' });
});

app.post('/mods/:id/reviews', requireAuth, (req, res) => {
    const targetMod = db.prepare('SELECT id, is_nsfw FROM mods WHERE id = ?').get(req.params.id);
    if (targetMod && targetMod.is_nsfw && !req.session.nsfwConfirmed) {
        return res.redirect(`/mods/${req.params.id}`);
    }
    const rating = Math.min(5, Math.max(1, parseInt(req.body.rating, 10) || 5));
    const comment = (req.body.comment || '').trim();
    if (!comment) return res.redirect(`/mods/${req.params.id}`);
    db.prepare(`INSERT INTO reviews (user_id, mod_id, rating, comment) VALUES (?, ?, ?, ?)`).run(req.session.user.id, req.params.id, rating, comment);
    res.redirect(`/mods/${req.params.id}?msg=ReviewSubmitted`);
});

app.get('/about', (req, res) => res.redirect('/#about'));
app.get('/privacy', (req, res) => res.redirect('/#data'));
app.get('/faq', (req, res) => res.redirect('/#guides'));

app.route('/contacts')
    .get((req, res) => res.redirect(req.query.sent === '1' ? '/?sent=1#contacts' : '/#contacts'))
    .post((req, res) => {
        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '').trim();
        const subject = String(req.body.subject || '').trim();
        const message = String(req.body.message || '').trim();
        if (!name || !email || !subject || !message
            || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
            || name.length > 100 || email.length > 150 || subject.length > 200 || message.length > 3000) {
            return res.status(400).render('contacts', { sent: false, error: 'Проверьте корректность заполнения всех полей.' });
        }
        db.prepare(`INSERT INTO feedback (name, email, subject, message, status) VALUES (?, ?, ?, ?, 'new')`)
          .run(name, email, subject, message);
        res.redirect('/?sent=1#contacts');
    });

// --- AUTH & PROFILE ---
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const generateOtpCode = () => String(crypto.randomInt(100000, 1000000));
const hashOtp = (email, purpose, code) => crypto.createHmac('sha256', sessionSecret)
    .update(`${email}:${purpose}:${code}`).digest('hex');
const verifyOtp = (email, purpose, code, storedHash) => {
    const expected = Buffer.from(hashOtp(email, purpose, code), 'hex');
    const actual = Buffer.from(String(storedHash || ''), 'hex');
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

app.route('/login')
    .get((req, res) => {
        const msgMap = {
            Registered: 'Аккаунт успешно создан и подтверждён! Теперь войдите в систему.',
            ResetSent: 'Пароль успешно обновлён! Войдите с новым паролем.'
        };
        res.render('login', { successMsg: msgMap[req.query.msg] || null });
    })
    .post((req, res) => {
        const email = (req.body.email || '').trim().toLowerCase();
        const user = db.prepare(`SELECT * FROM users WHERE LOWER(email) = ?`).get(email);
        if (user && bcrypt.compareSync(req.body.password || '', user.password_hash)) {
            if (user.is_blocked) return res.status(403).send('Account blocked');
            req.session.user = { id: user.id, name: user.name, role: user.role };
            req.session.passwordResetRequired = !!user.password_must_reset;
            return req.session.save(() => res.redirect('/'));
        }
        res.render('login', { error: 'Неверный email или пароль' });
    });

app.route('/register')
    .get((req, res) => {
        if (req.session.user) return res.redirect('/profile');
        if (res.locals.registrationClosed) {
            return res.status(403).render('register', { step: 'form', formData: {} });
        }
        res.render('register', { step: 'form', formData: {} });
    })
    .post(async (req, res) => {
        const name = (req.body.name || '').trim();
        const email = (req.body.email || '').trim().toLowerCase();
        const phone = (req.body.phone || '').trim() || 'Не указан';
        const password = req.body.password || '';
        const confirm = req.body.password_confirm || '';
        const formData = { name, email, phone: phone === 'Не указан' ? '' : phone };

        if (name.length < 2) {
            return res.render('register', { step: 'form', formData, error: 'Имя должно содержать минимум 2 символа.' });
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.render('register', { step: 'form', formData, error: 'Введите корректный адрес электронной почты.' });
        }
        if (password.length < 6) {
            return res.render('register', { step: 'form', formData, error: 'Пароль должен быть не короче 6 символов.' });
        }
        if (password !== confirm) {
            return res.render('register', { step: 'form', formData, error: 'Пароли не совпадают.' });
        }

        const existingUser = db.prepare(`SELECT id FROM users WHERE LOWER(email) = ?`).get(email);
        if (existingUser) {
            return res.render('register', { step: 'form', formData, error: 'Аккаунт с таким email уже существует.' });
        }

        const { total } = db.prepare('SELECT COUNT(*) AS total FROM users').get();
        if (total >= MAX_USERS) {
            return res.status(403).render('register', { step: 'form', formData, error: REGISTRATION_LIMIT_ERROR });
        }

        const now = Date.now();
        const prevCode = db.prepare(`SELECT * FROM email_codes WHERE email = ? AND purpose = 'register' ORDER BY id DESC LIMIT 1`).get(email);
        if (prevCode && (now - prevCode.created_at) < OTP_COOLDOWN_MS) {
            const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - prevCode.created_at)) / 1000);
            return res.render('register', {
                step: 'verify',
                formData: { email },
                info: `Код уже был отправлен ранее. Повторная отправка доступна через ${waitSec} сек.`
            });
        }

        const code = generateOtpCode();
        const codeHash = hashOtp(email, 'register', code);
        const payload = JSON.stringify({ name, phone, password_hash: bcrypt.hashSync(password, 10) });
        db.transaction(() => {
            db.prepare(`DELETE FROM email_codes WHERE email = ? AND purpose = 'register'`).run(email);
            db.prepare(`INSERT INTO email_codes (email, purpose, code, payload, attempts, expires_at, created_at) VALUES (?, 'register', ?, ?, 0, ?, ?)`)
              .run(email, codeHash, payload, now + OTP_TTL_MS, now);
        })();

        const mailRes = await sendCodeEmail(email, code, 'register');
        const info = mailRes.mode === 'smtp'
            ? 'Письмо с 6-значным кодом отправлено на вашу почту.'
            : (mailRes.mode === 'fallback'
                ? 'SMTP временно недоступен — код записан в лог сервера.'
                : 'Код сформирован (SMTP ещё не подключён).');

        res.render('register', { step: 'verify', formData: { email }, info, devCode: mailRes.devCode });
    });

app.post('/register/verify', (req, res) => {
    const email = (req.body.email || '').trim().toLowerCase();
    const code = (req.body.code || '').trim();
    const record = db.prepare(`SELECT * FROM email_codes WHERE email = ? AND purpose = 'register' ORDER BY id DESC LIMIT 1`).get(email);

    if (!record) {
        return res.render('register', { step: 'form', formData: { email }, error: 'Сессия подтверждения не найдена. Отправьте форму заново.' });
    }
    if (record.expires_at <= Date.now()) {
        db.prepare(`DELETE FROM email_codes WHERE id = ?`).run(record.id);
        return res.render('register', { step: 'form', formData: { email }, error: 'Срок действия кода истёк (10 минут). Запросите новый код.' });
    }
    if (record.attempts >= 5) {
        db.prepare(`DELETE FROM email_codes WHERE id = ?`).run(record.id);
        return res.render('register', { step: 'form', formData: { email }, error: 'Превышено число попыток ввода кода. Запросите новый код.' });
    }
    if (!verifyOtp(email, 'register', code, record.code)) {
        db.prepare(`UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?`).run(record.id);
        return res.render('register', { step: 'verify', formData: { email }, error: `Неверный код. Осталось попыток: ${4 - record.attempts}.` });
    }

    const { total } = db.prepare('SELECT COUNT(*) AS total FROM users').get();
    if (total >= MAX_USERS) {
        return res.status(403).render('register', { step: 'form', formData: { email }, error: REGISTRATION_LIMIT_ERROR });
    }

    try {
        const data = JSON.parse(record.payload);
        db.transaction(() => {
            db.prepare(`INSERT INTO users (name, email, phone, password_hash, role, is_blocked) VALUES (?, ?, ?, ?, 'user', 0)`)
              .run(data.name, email, data.phone || 'Не указан', data.password_hash);
            db.prepare(`DELETE FROM email_codes WHERE email = ? AND purpose = 'register'`).run(email);
        })();
        res.redirect('/login?msg=Registered');
    } catch (e) {
        res.render('register', { step: 'form', formData: { email }, error: 'Не удалось создать аккаунт: возможно, этот email уже занят.' });
    }
});

app.route('/forgot-password')
    .get((req, res) => res.render('forgot_password', { step: 'request', email: '' }))
    .post(async (req, res) => {
        const email = (req.body.email || '').trim().toLowerCase();
        const user = db.prepare(`SELECT id, is_blocked FROM users WHERE LOWER(email) = ?`).get(email);
        if (!user) {
            return res.render('forgot_password', { step: 'request', email, error: 'Аккаунт с таким email не найден.' });
        }
        if (user.is_blocked) {
            return res.render('forgot_password', { step: 'request', email, error: 'Этот аккаунт заблокирован.' });
        }

        const now = Date.now();
        const prevCode = db.prepare(`SELECT * FROM email_codes WHERE email = ? AND purpose = 'reset' ORDER BY id DESC LIMIT 1`).get(email);
        if (prevCode && (now - prevCode.created_at) < OTP_COOLDOWN_MS) {
            const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - prevCode.created_at)) / 1000);
            return res.render('forgot_password', {
                step: 'verify',
                email,
                info: `Код уже отправлен. Повторная отправка через ${waitSec} сек.`
            });
        }

        const code = generateOtpCode();
        const codeHash = hashOtp(email, 'reset', code);
        db.transaction(() => {
            db.prepare(`DELETE FROM email_codes WHERE email = ? AND purpose = 'reset'`).run(email);
            db.prepare(`INSERT INTO email_codes (email, purpose, code, payload, attempts, expires_at, created_at) VALUES (?, 'reset', ?, NULL, 0, ?, ?)`)
              .run(email, codeHash, now + OTP_TTL_MS, now);
        })();

        const mailRes = await sendCodeEmail(email, code, 'reset');
        const info = mailRes.mode === 'smtp'
            ? 'Код восстановления отправлен на вашу почту.'
            : 'Код восстановления сформирован (SMTP ещё не подключён).';

        res.render('forgot_password', { step: 'verify', email, info, devCode: mailRes.devCode });
    });

app.post('/forgot-password/verify', (req, res) => {
    const email = (req.body.email || '').trim().toLowerCase();
    const code = (req.body.code || '').trim();
    const newPassword = req.body.new_password || '';
    const confirmPassword = req.body.confirm_password || '';

    if (newPassword.length < 6) {
        return res.render('forgot_password', { step: 'verify', email, error: 'Новый пароль должен быть не короче 6 символов.' });
    }
    if (newPassword !== confirmPassword) {
        return res.render('forgot_password', { step: 'verify', email, error: 'Пароли не совпадают.' });
    }

    const record = db.prepare(`SELECT * FROM email_codes WHERE email = ? AND purpose = 'reset' ORDER BY id DESC LIMIT 1`).get(email);
    if (!record || record.expires_at <= Date.now()) {
        if (record) db.prepare(`DELETE FROM email_codes WHERE id = ?`).run(record.id);
        return res.render('forgot_password', { step: 'request', email, error: 'Код не найден или истёк. Запросите новый.' });
    }
    if (record.attempts >= 5) {
        db.prepare(`DELETE FROM email_codes WHERE id = ?`).run(record.id);
        return res.render('forgot_password', { step: 'request', email, error: 'Превышено число попыток. Запросите новый код.' });
    }
    if (!verifyOtp(email, 'reset', code, record.code)) {
        db.prepare(`UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?`).run(record.id);
        return res.render('forgot_password', { step: 'verify', email, error: `Неверный код. Осталось попыток: ${4 - record.attempts}.` });
    }

    const hash = bcrypt.hashSync(newPassword, 10);
    db.transaction(() => {
        db.prepare(`UPDATE users SET password_hash = ? WHERE LOWER(email) = ?`).run(hash, email);
        db.prepare(`DELETE FROM email_codes WHERE email = ? AND purpose = 'reset'`).run(email);
    })();

    res.redirect('/login?msg=ResetSent');
});

app.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});

app.get('/profile', requireAuth, (req, res) => {
    const modpacks = db.prepare(`SELECT * FROM modpacks WHERE user_id = ? ORDER BY created_at DESC`).all(req.session.user.id);
    const getItems = db.prepare(`SELECT m.id, m.title, m.game_title, m.file_size_mb, mi.load_order FROM modpack_items mi JOIN mods m ON mi.mod_id = m.id WHERE mi.modpack_id = ? ORDER BY mi.load_order ASC`);
    modpacks.forEach(p => { p.items = getItems.all(p.id); });
    const favorites = db.prepare(`SELECT mods.* FROM favorites JOIN mods ON favorites.mod_id = mods.id WHERE favorites.user_id = ?`).all(req.session.user.id);
    res.render('profile', {
        modpacks,
        favorites,
        passwordResetRequired: !!req.session.passwordResetRequired
    });
});

app.post('/profile/password', requireAuth, (req, res) => {
    const password = String(req.body.password || '');
    const confirm = String(req.body.password_confirm || '');
    if (password.length < 12 || password !== confirm) {
        return res.status(400).render('profile', {
            modpacks: [],
            favorites: [],
            passwordError: 'Пароль должен быть не короче 12 символов и совпадать в обоих полях.'
        });
    }
    db.prepare(`UPDATE users SET password_hash = ?, password_must_reset = 0 WHERE id = ?`)
      .run(bcrypt.hashSync(password, 12), req.session.user.id);
    req.session.passwordResetRequired = false;
    res.redirect('/profile');
});

app.post('/favorites/toggle/:id', requireAuth, (req, res) => {
    const exists = db.prepare(`SELECT 1 FROM favorites WHERE user_id = ? AND mod_id = ?`).get(req.session.user.id, req.params.id);
    if (exists) db.prepare(`DELETE FROM favorites WHERE user_id = ? AND mod_id = ?`).run(req.session.user.id, req.params.id);
    else db.prepare(`INSERT INTO favorites (user_id, mod_id) VALUES (?, ?)`).run(req.session.user.id, req.params.id);
    res.redirect(req.get('Referrer') || `/mods/${req.params.id}`);
});

// --- MODPACK BUILDER ---
app.get('/modpack', (req, res) => {
    if (!req.session.cart) req.session.cart = [];
    const cartMods = req.session.cart.length > 0 
        ? db.prepare(`SELECT * FROM mods WHERE id IN (${req.session.cart.map(() => '?').join(',')})`).all(req.session.cart) 
        : [];
    res.render('modpack_builder', { cartMods });
});

app.post('/modpack/add/:id', (req, res) => {
    if (!req.session.cart) req.session.cart = [];
    const modId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(modId) || modId <= 0) return res.status(400).redirect('/catalog');
    const mod = db.prepare('SELECT id FROM mods WHERE id = ?').get(modId);
    if (!mod) return res.status(404).redirect('/catalog');
    if (!req.session.cart.includes(String(modId))) req.session.cart.push(String(modId));
    res.redirect('back');
});

app.post('/modpack/remove/:id', (req, res) => {
    if (req.session.cart) req.session.cart = req.session.cart.filter(id => String(id) !== String(req.params.id));
    res.redirect('/modpack');
});

app.post('/modpack/checkout', requireAuth, (req, res) => {
    if (!req.session.cart || req.session.cart.length === 0) return res.status(400).redirect('/modpack');
    const positiveIds = [...new Set(req.session.cart.map(Number).filter(id => Number.isInteger(id) && id > 0))];
    const mods = positiveIds.length
        ? db.prepare(`SELECT * FROM mods WHERE is_available = 1 AND id IN (${positiveIds.map(() => '?').join(',')})`).all(positiveIds)
        : [];
    if (mods.length === 0) {
        req.session.cart = [];
        return res.status(400).redirect('/modpack');
    }
    const totalSize = mods.reduce((sum, m) => sum + (m.file_size_mb || 0), 0);

    const insertModpack = db.prepare(`INSERT INTO modpacks (user_id, target_game_version, install_method, notes, total_size_mb, status) VALUES (?, ?, ?, ?, ?, 'new')`);
    const insertItem = db.prepare(`INSERT INTO modpack_items (modpack_id, mod_id, load_order, size_at_save) VALUES (?, ?, ?, ?)`);
    
    db.transaction(() => {
        const info = insertModpack.run(req.session.user.id, req.body.target_game_version || 'Latest', req.body.install_method || 'Manual', req.body.notes || '', totalSize);
        mods.forEach((m, idx) => insertItem.run(info.lastInsertRowid, m.id, idx + 1, m.file_size_mb || 0));
    })();
    
    req.session.cart = [];
    res.redirect('/profile');
});

// --- ADMIN PANEL ---
app.get('/admin', requireAdmin, (req, res) => {
    const stats = {
        users: db.prepare(`SELECT COUNT(*) as c FROM users`).get().c,
        mods: db.prepare(`SELECT COUNT(*) as c FROM mods`).get().c,
        modpacks: db.prepare(`SELECT COUNT(*) as c FROM modpacks`).get().c,
        reviews: db.prepare(`SELECT COUNT(*) as c FROM reviews`).get().c
    };
    const pendingReviews = db.prepare(`SELECT r.*, u.name AS user_name, m.title AS mod_title FROM reviews r LEFT JOIN users u ON r.user_id = u.id LEFT JOIN mods m ON r.mod_id = m.id WHERE r.is_approved = 0 ORDER BY r.created_at DESC`).all();
    const allMods = db.prepare(`SELECT m.*, c.name AS cat_name FROM mods m LEFT JOIN categories c ON m.category_id = c.id ORDER BY m.id DESC`).all();
    const feedbackList = db.prepare(`SELECT * FROM feedback ORDER BY CASE WHEN status = 'new' THEN 0 ELSE 1 END, created_at DESC`).all();
    res.render('admin/dashboard', { stats, pendingReviews, allMods, feedbackList });
});

app.post('/admin/mods', requireAdmin, upload.single('cover'), checkCsrf, validateUploadedImage, (req, res) => {
    const imgUrl = req.file ? `/uploads/${req.file.filename}` : (req.body.image_url && req.body.image_url.trim() ? req.body.image_url.trim() : "/images/logo.png");
    db.prepare(`INSERT INTO mods (title, game_title, game_version, category_id, description, install_instructions, source_url, image_url, file_size_mb, is_nsfw, is_available) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`)
      .run(
          req.body.title || 'Untitled',
          req.body.game_title || 'Deadlock',
          req.body.game_version || 'Latest',
          req.body.category_id || 1,
          req.body.description || 'Описание мода',
          req.body.install_instructions || '1. Скачайте мод по ссылке.\n2. Установите в папку игры.',
          req.body.source_url || 'https://gamebanana.com',
          imgUrl,
          Number(req.body.file_size_mb) || 1.0,
          req.body.is_nsfw ? 1 : 0
      );
    res.redirect('/admin');
});

app.post('/admin/mods/delete/:id', requireAdmin, (req, res) => {
    const deleteTx = db.transaction((modId) => {
        db.prepare(`DELETE FROM modpack_items WHERE mod_id = ?`).run(modId);
        db.prepare(`DELETE FROM reviews WHERE mod_id = ?`).run(modId);
        db.prepare(`DELETE FROM favorites WHERE mod_id = ?`).run(modId);
        db.prepare(`DELETE FROM mods WHERE id = ?`).run(modId);
    });
    deleteTx(req.params.id);
    res.redirect('/admin');
});

app.post('/admin/reviews/:id/approve', requireAdmin, (req, res) => {
    db.prepare(`UPDATE reviews SET is_approved = 1 WHERE id = ?`).run(req.params.id);
    res.redirect('/admin');
});

app.post('/admin/reviews/:id/delete', requireAdmin, (req, res) => {
    db.prepare(`DELETE FROM reviews WHERE id = ?`).run(req.params.id);
    res.redirect('/admin');
});

app.post('/admin/feedback/:id/process', requireAdmin, (req, res) => {
    db.prepare(`UPDATE feedback SET status = CASE WHEN status = 'new' THEN 'processed' ELSE 'new' END WHERE id = ?`).run(req.params.id);
    res.redirect('/admin');
});

app.post('/admin/feedback/:id/delete', requireAdmin, (req, res) => {
    db.prepare(`DELETE FROM feedback WHERE id = ?`).run(req.params.id);
    res.redirect('/admin');
});

app.use((req, res) => res.status(404).render('error', { msg: '404 - Not Found' }));
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        const message = err.code === 'LIMIT_FILE_SIZE'
            ? 'Файл слишком большой. Максимальный размер — 5 МБ.'
            : 'Допускается только один файл изображения.';
        return res.status(400).render('error', { msg: message });
    }
    console.error(err.stack);
    res.status(500).render('error', { msg: '500 - Internal Server Error' });
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => console.log(`HornyHo MVP running on http://localhost:${PORT}`));

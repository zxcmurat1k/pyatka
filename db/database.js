const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const dbPath = process.env.HORNYHO_DB_PATH
    ? path.resolve(process.env.HORNYHO_DB_PATH)
    : path.join(__dirname, 'modforge.db');
const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

const gameSeeds = [
    { slug: 'deadlock', name: 'Deadlock', genres: ['Шутеры', 'Стратегии'] },
    { slug: 'terraria', name: 'Terraria', genres: ['Песочница', 'Приключения'] },
    { slug: 'skyrim-se', name: 'Skyrim SE', genres: ['Ролевые игры', 'Открытый мир'] },
    { slug: 'minecraft', name: 'Minecraft', genres: ['Песочница', 'Выживание'] },
    { slug: 'cyberpunk-2077', name: 'Cyberpunk 2077', genres: ['Ролевые игры', 'Экшен'] },
    { slug: 'grand-theft-auto-v', name: 'Grand Theft Auto V', genres: ['Экшен', 'Открытый мир'] },
    { slug: 'grand-theft-auto-vi', name: 'Grand Theft Auto VI', genres: ['Экшен', 'Открытый мир'], isNew: 1 },
    { slug: 'dota-2', name: 'Dota 2', genres: ['Стратегии', 'MOBA'] },
    { slug: 'elden-ring', name: 'Elden Ring', genres: ['Ролевые игры', 'Souls-like'] },
    { slug: 'counter-strike-2', name: 'Counter-Strike 2', genres: ['Шутеры', 'Тактика'] },
    { slug: 'world-of-warcraft', name: 'World of Warcraft', genres: ['Ролевые игры', 'MMORPG'] },
    { slug: 'marvel-rivals', name: 'Marvel Rivals', genres: ['Шутеры', 'Экшен'], isNew: 1 },
    { slug: 'fortnite', name: 'Fortnite', genres: ['Шутеры', 'Симуляторы'] },
    { slug: 'valorant', name: 'VALORANT', genres: ['Шутеры', 'Тактика'] },
    { slug: 'overwatch-2', name: 'Overwatch 2', genres: ['Шутеры', 'Экшен'] },
    { slug: 'pubg-battlegrounds', name: 'PUBG: BATTLEGROUNDS', genres: ['Шутеры', 'Выживание'] },
    { slug: 'ultrakill', name: 'ULTRAKILL', genres: ['Шутеры', 'Инди'] },
    { slug: 'scrap-mechanic', name: 'Scrap Mechanic', genres: ['Песочница', 'Симуляторы'] },
    { slug: 'baldurs-gate-3', name: "Baldur's Gate 3", genres: ['Ролевые игры', 'Стратегии'] },
    { slug: 'the-witcher-3', name: 'The Witcher 3', genres: ['Ролевые игры', 'Открытый мир'] },
    { slug: 'fallout-4', name: 'Fallout 4', genres: ['Ролевые игры', 'Выживание'] },
    { slug: 'fallout-new-vegas', name: 'Fallout: New Vegas', genres: ['Ролевые игры', 'Классика'] },
    { slug: 'stardew-valley', name: 'Stardew Valley', genres: ['Симуляторы', 'Инди'] },
    { slug: 'rimworld', name: 'RimWorld', genres: ['Стратегии', 'Симуляторы'] },
    { slug: 'factorio', name: 'Factorio', genres: ['Стратегии', 'Симуляторы'] },
    { slug: 'valheim', name: 'Valheim', genres: ['Выживание', 'Кооператив'] },
    { slug: 'palworld', name: 'Palworld', genres: ['Выживание', 'Открытый мир'] },
    { slug: 'lethal-company', name: 'Lethal Company', genres: ['Хоррор', 'Кооператив'] },
    { slug: 'helldivers-2', name: 'Helldivers 2', genres: ['Шутеры', 'Кооператив'] },
    { slug: 'stalker-2', name: 'S.T.A.L.K.E.R. 2', genres: ['Шутеры', 'Выживание'], isNew: 1 },
    { slug: 'red-dead-redemption-2', name: 'Red Dead Redemption 2', genres: ['Экшен', 'Открытый мир'] },
    { slug: 'subnautica', name: 'Subnautica', genres: ['Выживание', 'Приключения'] },
    { slug: 'no-mans-sky', name: "No Man's Sky", genres: ['Выживание', 'Песочница'] },
    { slug: 'garrys-mod', name: "Garry's Mod", genres: ['Песочница', 'Инди'] },
    { slug: 'left-4-dead-2', name: 'Left 4 Dead 2', genres: ['Шутеры', 'Кооператив'] },
    { slug: 'team-fortress-2', name: 'Team Fortress 2', genres: ['Шутеры', 'Классика'] },
    { slug: 'rust', name: 'Rust', genres: ['Выживание', 'Шутеры'] },
    { slug: 'dayz', name: 'DayZ', genres: ['Выживание', 'Шутеры'] },
    { slug: 'euro-truck-simulator-2', name: 'Euro Truck Simulator 2', genres: ['Симуляторы', 'Гонки'] },
    { slug: 'assetto-corsa', name: 'Assetto Corsa', genres: ['Гонки', 'Симуляторы'] },
    { slug: 'beamng-drive', name: 'BeamNG.drive', genres: ['Симуляторы', 'Песочница'] },
    { slug: 'hollow-knight', name: 'Hollow Knight', genres: ['Инди', 'Платформеры'] },
    { slug: 'hades', name: 'Hades', genres: ['Рогалики', 'Экшен'] },
    { slug: 'the-binding-of-isaac', name: 'The Binding of Isaac', genres: ['Рогалики', 'Инди'] },
    { slug: 'project-zomboid', name: 'Project Zomboid', genres: ['Выживание', 'Симуляторы'] },
    { slug: 'ark-survival-ascended', name: 'ARK: Survival Ascended', genres: ['Выживание', 'Открытый мир'] },
    { slug: 'mount-and-blade-2-bannerlord', name: 'Mount & Blade II: Bannerlord', genres: ['Стратегии', 'Ролевые игры'] },
    { slug: 'hearts-of-iron-iv', name: 'Hearts of Iron IV', genres: ['Стратегии', 'Исторические'] },
    { slug: 'cities-skylines-ii', name: 'Cities: Skylines II', genres: ['Стратегии', 'Симуляторы'] },
    { slug: 'mobile-legends-bang-bang', name: 'Mobile Legends: Bang Bang', genres: ['Мобильные игры', 'MOBA'] }
];

const canonicalGameAliases = new Map([
    ['the elder scrolls v: skyrim se', 'Skyrim SE']
]);

const slugifyGame = (name) => name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'game';

const schemaPath = path.join(__dirname, 'schema.sql');
if (fs.existsSync(schemaPath)) {
    db.exec(fs.readFileSync(schemaPath, 'utf8'));
}

const modCols = db.prepare("PRAGMA table_info(mods)").all().map(c => c.name);
if (!modCols.includes('is_nsfw')) {
    db.exec("ALTER TABLE mods ADD COLUMN is_nsfw INTEGER NOT NULL DEFAULT 0;");
}
if (!modCols.includes('subcategory_slug')) {
    db.exec("ALTER TABLE mods ADD COLUMN subcategory_slug TEXT DEFAULT 'all';");
}

const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
if (!userCols.includes('password_must_reset')) {
    db.exec("ALTER TABLE users ADD COLUMN password_must_reset INTEGER NOT NULL DEFAULT 0;");
}

const checkAdmin = db.prepare(`SELECT id FROM users WHERE email = ?`).get('admin@modforge.local');
if (!checkAdmin) {
    const bootstrapPassword = process.env.ADMIN_BOOTSTRAP_PASSWORD;
    if (bootstrapPassword) {
        const hash = bcrypt.hashSync(bootstrapPassword, 10);
        db.prepare(`INSERT INTO users (name, email, phone, password_hash, role, is_blocked, password_must_reset) VALUES (?, ?, ?, ?, 'admin', 0, 1)`)
          .run('Admin', 'admin@modforge.local', '+00000000000', hash);
    } else {
        console.warn('[HORNYHO] No admin user seeded; set ADMIN_BOOTSTRAP_PASSWORD to bootstrap.');
    }
}

db.exec(`
CREATE TABLE IF NOT EXISTS email_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    purpose TEXT NOT NULL CHECK(purpose IN ('register', 'reset')),
    code TEXT NOT NULL,
    payload TEXT,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
);
`);

db.prepare(`
    DELETE FROM email_codes
    WHERE expires_at < ?
       OR length(code) != 64
       OR code GLOB '*[^0-9a-f]*'
`).run(Date.now());

db.exec(`
CREATE TABLE IF NOT EXISTS sessions (
    sid TEXT PRIMARY KEY,
    sess TEXT NOT NULL,
    expire INTEGER NOT NULL
);
`);

db.exec(`
CREATE TABLE IF NOT EXISTS games (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    genres TEXT NOT NULL DEFAULT '[]',
    downloads_count INTEGER NOT NULL DEFAULT 0,
    cover_url TEXT,
    is_new INTEGER NOT NULL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS game_subcategories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id INTEGER NOT NULL,
    slug TEXT NOT NULL,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE(game_id, slug),
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);
`);

const seedGame = db.prepare(`
    INSERT OR IGNORE INTO games (slug, name, genres, downloads_count, is_new)
    VALUES (?, ?, ?, ?, ?)
`);
const normalizeGameName = (name) => {
    const trimmed = String(name || '').trim();
    return canonicalGameAliases.get(trimmed.toLowerCase()) || trimmed;
};
const gameSeedByName = new Map(gameSeeds.map(game => [game.name.toLowerCase(), game]));
const modGameStats = db.prepare(`
    SELECT game_title, COUNT(*) AS mods_count, COALESCE(SUM(downloads_count), 0) AS downloads_count
    FROM mods
    WHERE is_available = 1 AND TRIM(game_title) != ''
    GROUP BY game_title
`).all();
const existingGames = new Map();

for (const modGame of modGameStats) {
    const name = normalizeGameName(modGame.game_title);
    const seed = gameSeedByName.get(name.toLowerCase());
    const slug = seed ? seed.slug : slugifyGame(name);
    const current = existingGames.get(slug) || {
        name: seed ? seed.name : name,
        genres: seed ? seed.genres : ['Другие'],
        isNew: seed ? seed.isNew || 0 : 0,
        modsCount: 0,
        downloadsCount: 0
    };
    current.modsCount += modGame.mods_count;
    current.downloadsCount += modGame.downloads_count;
    existingGames.set(slug, current);
}

const seedCatalog = db.transaction(() => {
    for (const [slug, game] of existingGames) {
        seedGame.run(slug, game.name, JSON.stringify(game.genres), game.downloadsCount, game.isNew);
    }

    let gameCount = db.prepare('SELECT COUNT(*) AS count FROM games').get().count;
    for (const game of gameSeeds) {
        if (gameCount >= 50) break;
        const result = seedGame.run(
            game.slug,
            game.name,
            JSON.stringify(game.genres),
            0,
            game.isNew || 0
        );
        gameCount += result.changes;
    }

    const updateGameDownloads = db.prepare('UPDATE games SET downloads_count = ? WHERE slug = ?');
    for (const [slug, game] of existingGames) {
        updateGameDownloads.run(game.downloadsCount, slug);
    }

    const insertAllSubcategory = db.prepare(`
        INSERT OR IGNORE INTO game_subcategories (game_id, slug, name, sort_order)
        VALUES (?, 'all', 'Все', 0)
    `);
    for (const game of db.prepare('SELECT id FROM games').all()) {
        insertAllSubcategory.run(game.id);
    }

    db.exec(`
        INSERT OR IGNORE INTO game_subcategories (game_id, slug, name, sort_order)
        SELECT games.id, categories.slug, categories.name, categories.id
        FROM games
        JOIN mods ON mods.game_title = games.name
            OR (games.slug = 'skyrim-se' AND mods.game_title = 'The Elder Scrolls V: Skyrim SE')
        JOIN categories ON categories.id = mods.category_id
        WHERE mods.is_available = 1
        GROUP BY games.id, categories.id
    `);

    db.prepare(`
        UPDATE mods
        SET subcategory_slug = (
            SELECT categories.slug FROM categories WHERE categories.id = mods.category_id
        )
        WHERE (subcategory_slug = 'all' OR subcategory_slug IS NULL OR TRIM(subcategory_slug) = '')
            AND category_id IS NOT NULL
            AND EXISTS (SELECT 1 FROM categories WHERE categories.id = mods.category_id)
    `).run();
});
seedCatalog();

const updateGameCover = db.prepare('UPDATE games SET cover_url = ? WHERE slug = ? AND cover_url IS NOT ?');
for (const game of db.prepare('SELECT slug, cover_url FROM games').all()) {
    const coverFile = path.join(__dirname, '..', 'public', 'images', 'games', `${game.slug}.webp`);
    const coverUrl = `/images/games/${game.slug}.webp`;
    if (fs.existsSync(coverFile) && game.cover_url !== coverUrl) {
        updateGameCover.run(coverUrl, game.slug);
    }
}

module.exports = db;

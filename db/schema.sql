CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT DEFAULT 'user',
    is_blocked INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS mods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    game_title TEXT NOT NULL,
    game_version TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    install_instructions TEXT NOT NULL,
    source_url TEXT NOT NULL,
    download_url TEXT,
    image_url TEXT,
    file_size_mb REAL NOT NULL,
    downloads_count INTEGER DEFAULT 0,
    is_nsfw INTEGER NOT NULL DEFAULT 0,
    is_available INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(category_id) REFERENCES categories(id)
);

CREATE TABLE IF NOT EXISTS modpacks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    name TEXT NOT NULL DEFAULT 'Сборка',
    target_game_version TEXT NOT NULL,
    install_method TEXT NOT NULL,
    notes TEXT,
    total_size_mb REAL NOT NULL,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS modpack_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    modpack_id INTEGER NOT NULL,
    mod_id INTEGER NOT NULL,
    load_order INTEGER NOT NULL,
    size_at_save REAL NOT NULL,
    FOREIGN KEY(modpack_id) REFERENCES modpacks(id),
    FOREIGN KEY(mod_id) REFERENCES mods(id)
);

CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    mod_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    comment TEXT,
    is_approved INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(mod_id) REFERENCES mods(id)
);

CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT DEFAULT 'new',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL,
    mod_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id, mod_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(mod_id) REFERENCES mods(id)
);

INSERT OR IGNORE INTO categories (id, name, slug) VALUES 
(1, 'Скины и модели', 'skins'),
(2, 'Технические и механизмы', 'tech'),
(3, 'Интерфейс (HUD)', 'ui-hud'),
(4, 'Оптимизация и фиксы', 'optimization'),
(5, '18+ Контент', 'nsfw-18');

CREATE TABLE IF NOT EXISTS admin_audit_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_user_id INTEGER,
    admin_name TEXT NOT NULL,
    action TEXT NOT NULL,
    target_type TEXT NOT NULL,
    target_id TEXT,
    details TEXT NOT NULL DEFAULT '',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

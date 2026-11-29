# PROJECT_MAP — HornyHo (`/var/www/pyatka`)

Активная рабочая ветка: `redisign`, создана от `main`. Production-сайт должен обновляться только после merge и restart `hornyho`.

## Стек и структура
- Node.js + Express 4 + EJS 7 + better-sqlite3.
- `server.js`: порт 3000, Helmet, express-session, rate-limit, CSRF, multer, auth, OTP и все HTTP-маршруты.
- `db/database.js`: открывает `db/modforge.db`, применяет `db/schema.sql`, добавляет недостающие поля `mods.is_nsfw` и `mods.subcategory_slug` через `ALTER TABLE`, создаёт `email_codes`, `games` и `game_subcategories` через `CREATE TABLE IF NOT EXISTS`, заполняет каталог 50 играми, гарантирует админа и задаёт `games.cover_url` для обложек `.webp`, файл которых существует.
- `utils/mailer.js`: Nodemailer; skeleton/fallback/smtp режимы для OTP-писем.
- Статика только в `public/`: `public/css/style.css`, `public/js/script.js`, `public/images/`, `public/uploads/`. Legacy-папка `assets/` удалена; не добавлять ссылки на неё и не восстанавливать её.

## Views
- `index.ejs`, `catalog.ejs`, `mod_details.ejs`, `modpack_builder.ejs`
- `login.ejs`, `register.ejs`, `forgot_password.ejs`, `profile.ejs`
- `contacts.ejs`, `generic.ejs`, `error.ejs`, `game_mods.ejs`
- `admin/dashboard.ejs`, `partials/header.ejs`, `partials/footer.ejs`, `partials/social_links.ejs`

Общий navbar/footer вынесены в `views/partials/header.ejs` и `views/partials/footer.ejs`; ссылки на сообщества вынесены в `views/partials/social_links.ejs`. Navbar показывает вход либо профильные действия и скользящий активный индикатор; регистрация доступна во вкладке auth-экрана. Footer компактный, кнопка «Наверх» плавающая. Домашняя страница и остальные шаблоны подключают shared partials.

## SQLite таблицы (`db/modforge.db`)
Всего: 11 (`schema.sql` + runtime `email_codes`, `games`, `game_subcategories`).
- `users`: аккаунты, хеши, роли, блокировки.
- `categories`: категории модов (`slug`, описание).
- `mods`: карточки модов, NSFW-флаг и slug подкатегории.
- `modpacks`: сохранённые сборки пользователя.
- `modpack_items`: элементы сборки с порядком и размером на момент сохранения.
- `reviews`: отзывы с премодерацией.
- `feedback`: обращения из формы контактов.
- `favorites`: избранное пользователя по паре `user_id/mod_id`.
- `email_codes`: OTP-регистрация/сброс, payload, попытки и сроки жизни.
- `games`: каталог игр, slug, жанры, счётчик скачиваний и отметка новинки; базовый каталог содержит 50 записей.
- `game_subcategories`: подкатегории игр со счётчиками модов, вычисляемыми при запросе.

База содержит 20 исходных модов. Схемные изменения допускаются только с `.bak`, через `ALTER TABLE` или `CREATE TABLE IF NOT EXISTS`.

## Ключевые маршруты (`server.js`)
Всего HTTP-endpoints: 32.
- Публичные: `GET /`, `GET /catalog`, `GET /catalog/:gameSlug`, `GET /mods/:id`, `GET /about|/faq|/privacy`.
- Отзывы и избранное: `POST /mods/:id/reviews`, `POST /favorites/toggle/:id`.
- Контакты: `GET/POST /contacts`.
- Auth: `GET/POST /login`, `GET/POST /register`, `POST /register/verify`, `GET/POST /forgot-password`, `POST /forgot-password/verify`, `GET /logout`.
- Профиль: `GET /profile`.
- Сборщик: `GET /modpack`, `POST /modpack/add/:id`, `POST /modpack/remove/:id`, `POST /modpack/checkout`.
- Админка: `GET /admin`; `POST /admin/mods`, `/admin/mods/delete/:id`, `/admin/reviews/:id/approve`, `/admin/reviews/:id/delete`, `/admin/feedback/:id/process`, `/admin/feedback/:id/delete`.
- Неизвестные URL и ошибки рендерят `error.ejs`.

## Каталог
- `GET /catalog`: поиск `q`, фильтры по жанру, сортировка игр (`recommended`, `downloads`, `mods`, `alpha`) и обратная совместимость со старым `?game=...` через redirect.
- `GET /catalog/:gameSlug`: фильтры модов `q`, `sub`, `category`, `version`, `nsfw=0|1`; сортировки `recommended`, `downloads`, `newest`, `size`, `alpha`.
- Старое имя `The Elder Scrolls V: Skyrim SE` связывается с каталоговой игрой `Skyrim SE`.
- Каталог использует `games` и `game_subcategories`; `games.cover_url` может задавать изображение карточки, а при пустом URL или ошибке загрузки сохраняется типографская заглушка.

## Res.locals
Глобально доступны:
- `csrfToken`: токен сессии; обязательное `_csrf` для обычных POST-запросов.
- `user`: `{ id, name, role }` или `null`.
- `cartCount`: длина `req.session.cart`.
- `appName`: `HornyHo`.
- `categories`: все категории БД.
- `currentPage`: `index`, `catalog`, `builder`, `contacts`, `admin`, `profile`, `login` или пустая строка.
- `registrationClosed`: `true`, если число пользователей достигло лимита 50.

## Активные функции
- Регистрация с bcrypt и 6-значным OTP по email.
- Вход/выход, блокировка аккаунта, сброс пароля через OTP.
- Сессии корзины сборщика, избранное и сохранённые модпаки.
- Отзывы с премодерацией и админ-управление модами/отзывами/обращениями.
- Скелет e-mail доставки до настройки SMTP через `.env`.

## Frontend redesign
- `views/index.ejs`: компактная главная с hero, превью-скриншотами с CSS fallback, скрещёнными marquee-лентами и витриной популярных модов с динамическими изображениями `mods.image_url`.
- `views/partials/header.ejs` / `views/partials/footer.ejs` / `views/partials/social_links.ejs`: общая адаптивная навигация, auth/cart state, закрытая регистрация, footer и SVG-ссылки сообщества.
- `views/catalog.ejs`: edge-to-edge каталог игр с поиском, сортировкой, четырьмя режимами отображения (лента, плитки, крупные плитки, строки), обложками `games.cover_url` и типографским fallback, сохранением режима в `localStorage` и меню подкатегорий.
- `views/game_mods.ejs`: моды выбранной игры, подкатегории, фильтры и действия добавления в сборку/избранное без превью изображений.
- `views/mod_details.ejs`: mod metadata, installation steps, related mods, favorites and reviews.
- `views/modpack_builder.ejs`: session cart, size summary, removal, authenticated checkout and five step-specific preview screenshots with placeholder fallback.
- `views/login.ejs` и `views/register.ejs`: единый экран с вкладками входа/регистрации и сохранённым OTP-потоком; `views/forgot_password.ejs` обслуживает OTP-сброс пароля.
- `views/profile.ejs`: saved modpacks and favorite mods.
- `views/contacts.ejs`, `views/generic.ejs`, `views/error.ejs`: feedback form, information pages and error screen.
- `views/admin/dashboard.ejs`: mod management, review moderation and feedback actions.
- `public/css/style.css`: Palette #4791, адаптивные внутренние страницы, route-specific фоновые паттерны, wireframe image fallbacks, hard shadows и hover treatments.
- `public/js/script.js`: smart-hide/show navbar, мобильное меню, sliding nav indicator, переключатель пяти шагов сборщика, четыре режима каталога, горизонтальная лента и popover-меню подкатегорий, плавающая кнопка «Наверх» и homepage interactions.

## Текущая структура файлов ветки `redisign`
- `views/`: все перечисленные выше страницы, `game_mods.ejs`, `admin/dashboard.ejs` и общие `partials/`
- `public/css/`: `style.css`
- `public/js/`: `script.js`
- `public/images/`: `brand/`, `games/`, `hero/`, `ui/`, `icons/` и корневые изображения сайта
- `public/uploads/`: runtime-файлы загрузок

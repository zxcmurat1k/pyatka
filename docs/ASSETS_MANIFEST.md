# Спецификация визуальных ресурсов HornyHo

Ветка: `redisign`. Состояние после очистки: 2026-12-14. Манифест описывает текущие image slots и фактическую файловую структуру `public/images/`; uploads runtime не перечисляются. Игровые обложки автоматически не загружались.

## Как читать спецификацию

- Разрешения и вес ниже — рекомендации для новых исходников, а не ограничения существующего backend.
- Для скриншотов интерфейса и обложек предпочтителен `WEBP`; для прозрачной графики — `PNG` или векторный `SVG`.
- В каталоге игр предусмотрены файлы `<slug>.webp`. При подготовке не копируйте существующие JPG под новыми именами: используйте их как исходники для конвертации, если они подходят.
- «Текущий слот» означает, что страница уже содержит изображение, динамическое поле `image_url` или визуальную заглушку, которую можно заменить ресурсом. Отдельно помечены рекомендуемые, но пока не подключённые branding-файлы.

## Layout and Motion Contract

- The header pill is compact and sits 10px from the top; the shared catalog and builder content also starts with a 10px top offset. Catalog heading comes before its left sort/right view-switch row; the builder heading is left-aligned above its guide. Tune these in `public/css/style.css`.
- Homepage hero preview/background layers are static. Text marquees remain animated; they are content ribbons, not background layers.
- The homepage showcase uses actual available mods and database download totals. With an empty result set its heading is randomly selected from neutral labels, and no placeholder or empty state invents a download count.
- The catalog currently retains exactly 20 seeded game IDs (1–12, 14, 18–24); all game download totals are computed from available mod rows and are 0 while the mods table is empty.

## Аудит страниц и текущих слотов

| Страница / область | Текущие изображения и слоты | Что готовить |
|---|---|---|
| Главная `/` — Hero | Слоты `public/images/brand/catalog.*`, `showcase.*` и `builder.*`; маскот `public/images/jenny-logo.png`. | Имена изображений разрешаются из `brand/` или `brands/`; поддерживаются WEBP, AVIF, PNG, JPG, JPEG, GIF, BMP и SVG. Уже имеющийся `catalog.png` подключается автоматически; для ещё не загруженных слотов остаются заглушки. |
| Главная `/` — витрина модов | До 6 карточек используют `mods.image_url`; при пустом каталоге блок не показывает записи. | Сейчас 0 mods. Старые 21 image URL вместе с модами удалены; формы будущих записей используют существующий `/images/logo.png` по умолчанию или загружаемый файл. |
| Каталог `/catalog` | 20 DB игр поддерживают необязательный `games.cover_url`; все значения пусты, показывается типографская заглушка. | Оставлены первые 20 игр по `id ASC`. Два SVG в корне `games/` не находятся текущим cover resolver. |
| Страница игры `/catalog/:gameSlug` | Заголовок, жанры и список модов; обложки игры или модов в текущем шаблоне нет. | Дополнительные изображения не нужны; при будущем добавлении обложки использовать файл игры из таблицы 2. |
| Страница мода `/mods/:id` | Одно основное изображение `mod.image_url`; если значение задано, шаблон выводит `<img>`, а заглушку — только при пустом значении. Изображения похожих модов берутся из `image_url`. Отдельной галереи нет. | Исправить отсутствующие DB пути; для будущих URL предусмотреть fallback на случай 404. См. диагностику ниже. |
| Сборщик `/modpack` | Один динамический экран-предпросмотр; изображение меняется вместе с активным шагом, при отсутствии файла видна CSS-заглушка. | Пять снимков собственного UI подключены; см. таблицу 1. |
| Профиль `/profile` | Изображение каждого избранного мода берётся из `mod.image_url`; при отсутствии — заглушка 16:9. Карточки сохранённых сборок без обложек. | Повторно использовать изображения модов; отдельные файлы профиля не нужны. |
| Вход, регистрация, сброс пароля | `login.ejs`, `register.ejs`, `forgot_password.ejs`: изображения не выводятся. | Не нужны. |
| Контакты, информация, ошибка | `contacts.ejs`, `generic.ejs`, `error.ejs`: графические узоры реализованы CSS/SVG data URI; иллюстраций нет. | Не нужны. |
| Админка | `admin/dashboard.ejs`: форма загрузки изображения обложки мода. Формат принимает `.jpg`, `.jpeg`, `.png`, `.webp`; при загрузке сервер создаёт имя файла в `public/uploads/`. | Изображения для модов, если загружаются через форму; рекомендуемые параметры в таблице 1. |
| Header / footer | Название HornyHo и монограмма HH — текст/CSS. Favicon link отсутствует. Иконки соцсетей и режимов каталога — существующие SVG. | Иконки не готовить повторно. Опциональные logo/favicon-пути указаны в таблице 1 и не подключены сейчас. |

## Таблица 1 — Бренд, Hero и UI-заглушки

| Целевой путь / имя | Где используется | Формат и пропорции | Рекомендуемый размер и вес | Композиция / статус |
|---|---|---|---|---|
| `public/images/brand/mascot.png` | Возможный отдельный стикер маскота | PNG с прозрачностью, портрет 4:5 | 800×1000 px; до 250 KB | Не создан и не подключён. Hero уже использует `public/images/jenny-logo.png`; не копировать без согласования прав. |
| `public/images/brand/wordmark.svg` | Опциональная замена текстового логотипа в header/footer | SVG, горизонтальный 3:1 | Artboard 1200×400; до 50 KB | Чёткий контраст на тёмном фоне, безопасные поля 5%. Сейчас header/footer используют текст и не запрашивают логотип-картинку. |
| `public/images/brand/favicon.svg` | Опциональная favicon сайта (потребует отдельного подключения) | SVG, 1:1 | Artboard 64×64; до 20 KB | Простая монограмма HH с читаемым силуэтом в малом размере. Сейчас favicon отсутствует. Если нужен raster fallback: `public/images/brand/favicon-32.png` 32×32 и `favicon-180.png` 180×180, PNG. |
| `public/images/brand/catalog.<ext>` | Главная → заднее окно «Каталог игр» | WEBP/AVIF/PNG/JPG/JPEG/GIF/BMP/SVG, 16:9 | Рекомендуется 1280×720 px | Подключается автоматически по имени `catalog`; `catalog.png` уже есть. |
| `public/images/brand/showcase.<ext>` | Главная → переднее окно «MOD SHOWCASE» | WEBP/AVIF/PNG/JPG/JPEG/GIF/BMP/SVG, 16:9 | Рекомендуется 1280×720 px | Будет подключено после добавления файла с именем `showcase`. |
| `public/images/brand/builder.<ext>` | Главная → заднее окно «Конструктор сборок» | WEBP/AVIF/PNG/JPG/JPEG/GIF/BMP/SVG, 16:9 | Рекомендуется 1280×720 px | Будет подключено после добавления файла с именем `builder`. |
| `public/images/hero/hero-sfw.svg` | Legacy/available hero artwork | SVG | — | Файл присутствует, но текущая разметка/стили его не подключают. DB URL `/images/hero-sfw.jpg` отсутствует. |
| `public/images/mods/<slug>.jpg` (10 имеющихся JPG) | Потенциальные изображения модов | JPG | — | Файлы присутствуют, но ни одна из 21 DB записей не указывает в эту директорию; сопоставить с модами перед подключением. |
| `public/uploads/<имя, выдаваемое сервером>` (путь runtime) | `/mods/:id`, похожие моды, профиль → избранное; форма админки | WEBP/JPG/PNG/JPEG, 16:9 | 1280×720 px; целиться в 500 KB или меньше | Один скриншот на мод, без важных деталей у краёв. Через админку сервер сам генерирует имя файла. Сервер принимает максимум 1 файл размером 5 MiB; проверяет расширение `.jpg`, `.jpeg`, `.png`, `.webp`, соответствующий MIME type и сигнатуру magic bytes. |
| `public/images/ui/builder-step-{1..5}-*.webp` | `/modpack` → пять шагов сборщика | WEBP, 16:9 | около 1280×720 px | Все пять файлов присутствуют и подключены через шаблон/JS. |
| — | Игровые моды, auth, контакты, FAQ/about/privacy, error/empty states, admin lists | — | — | В текущей разметке нет самостоятельных image slots. Фоны и wireframe/empty-state иллюстрации сделаны CSS-градиентами, data URI и текстом; дополнительных файлов для них не готовить. |

### Фактические файлы в `public/images/` (33 image files; `public/uploads/` исключён)

| Файл | Текущие параметры | Наблюдение |
|---|---:|---|
| `public/images/` root | `jenny-logo.png`, `logo.png` | Оба файла существуют; `/images/logo.png` остаётся backend fallback для будущих mod entries. |
| `public/images/brand/` | `catalog.png`, `game.png`, `install.png`, `mods.png`, `save.png`, `version.png` | `catalog.png` используется домашним Hero; имена `game`, `version`, `mods`, `install`, `save` используются шагами сборщика. |
| `public/images/games/` | `cyberpunk.svg`, `skyrim.svg` | Единственные game image files в корне; текущий resolver ищет raster formats в `vertical/` и `tiles/`, не эти SVG. |
| `public/images/hero/` | `hero-sfw.svg` | Старые `/images/hero-sfw.jpg` и `/images/hero-nsfw.jpg` отсутствуют; homepage previews теперь используют `public/images/brand/`. |
| `public/images/icons/` | 10 SVG: `columns.svg`, `discord.svg`, `down-arrow.svg`, `github.svg`, `grid-square.svg`, `grid-view.svg`, `list-view.svg`, `plus.svg`, `search.svg`, `telegram.svg` | Имена и расширения в нижнем регистре. |
| `public/images/mods/` | 10 JPG: `calamity_content_expansion.jpg`, `cbbe_body_mature_skins_18.jpg`, `create.jpg`, `cyber_engine_tweaks.jpg`, `jenny_mod_schnurritvs_mod_18.jpg`, `magic_storage_system.jpg`, `skse64_script_extender.jpg`, `skyui_modern_inventory.jpg`, `sodium_performance_engine.jpg`, `unofficial_skyrim_se_patch_ussep.jpg` | Файлы существуют, но live DB сейчас не содержит `mods.image_url` записей. |
| `public/images/ui/` | `builder-step-1-game.webp` … `builder-step-5-save.webp` | Все пять файлов существуют. |

### Результат исправления image references

До очистки из 21 `mods.image_url` только `/images/logo.png` существовал; отсутствовали 12 ссылок `/images/hero-sfw.jpg` и по 2 ссылки `/images/games/{cyberpunk,minecraft,skyrim,terraria}.jpg`. Все 21 соответствующие mod row и зависимые записи были удалены транзакцией; активных `mods.image_url` ссылок теперь нет. Файлы не перемещались. Linux разрешает пути с учётом регистра.

Десять JPG в `public/images/mods/` остаются статическими ресурсами без связанных mod rows. Для последующих ручных записей выбирайте только существующий exact-case путь или используйте админскую загрузку. `games.cover_url` пусты у всех 20 оставшихся игр; startup-код выставляет WebP URL только при наличии соответствующего файла.

## Архивный pre-cleanup inventory (snapshot 2026-12-14, `id ASC`)

Это inventory до очистки. В live DB оставлены позиции 1–20 по буквальному правилу `ORDER BY id ASC LIMIT 20`; позиции 21–50 (30 игр) и их подкатегории удалены. Сейчас `games` содержит ровно 20 строк, все `cover_url` пусты. Архивный список ниже сохранён для аудита; его строки 21–50 не являются текущими записями.

| Позиция | ID | Игра | Slug | Файл |
|---:|---:|---|---|---|
| 1 | 1 | 436643 | `436643` | — |
| 2 | 2 | Baldur's Gate 3 | `baldurs-gate-3` | — |
| 3 | 3 | Cities: Skylines | `cities-skylines` | — |
| 4 | 4 | Cyberpunk 2077 | `cyberpunk-2077` | `cyberpunk.svg` |
| 5 | 5 | Grand Theft Auto V | `grand-theft-auto-v` | — |
| 6 | 6 | Minecraft | `minecraft` | — |
| 7 | 7 | S.T.A.L.K.E.R.: Call of Pripyat | `s-t-a-l-k-e-r-call-of-pripyat` | — |
| 8 | 8 | Stardew Valley | `stardew-valley` | — |
| 9 | 9 | Terraria | `terraria` | — |
| 10 | 10 | The Elder Scrolls V: Skyrim | `the-elder-scrolls-v-skyrim` | — |
| 11 | 11 | The Witcher 3: Wild Hunt | `the-witcher-3-wild-hunt` | — |
| 12 | 12 | Deadlock | `deadlock` | — |
| 13 | 14 | Skyrim SE | `skyrim-se` | `skyrim.svg` |
| 14 | 18 | Grand Theft Auto VI | `grand-theft-auto-vi` | — |
| 15 | 19 | Dota 2 | `dota-2` | — |
| 16 | 20 | Elden Ring | `elden-ring` | — |
| 17 | 21 | Counter-Strike 2 | `counter-strike-2` | — |
| 18 | 22 | World of Warcraft | `world-of-warcraft` | — |
| 19 | 23 | Marvel Rivals | `marvel-rivals` | — |
| 20 | 24 | Fortnite | `fortnite` | — |
| 21 | 25 | VALORANT | `valorant` | — |
| 22 | 26 | Overwatch 2 | `overwatch-2` | — |
| 23 | 27 | PUBG: BATTLEGROUNDS | `pubg-battlegrounds` | — |
| 24 | 28 | ULTRAKILL | `ultrakill` | — |
| 25 | 29 | Scrap Mechanic | `scrap-mechanic` | — |
| 26 | 31 | The Witcher 3 | `the-witcher-3` | — |
| 27 | 32 | Fallout 4 | `fallout-4` | — |
| 28 | 33 | Fallout: New Vegas | `fallout-new-vegas` | — |
| 29 | 35 | RimWorld | `rimworld` | — |
| 30 | 36 | Factorio | `factorio` | — |
| 31 | 37 | Valheim | `valheim` | — |
| 32 | 38 | Palworld | `palworld` | — |
| 33 | 39 | Lethal Company | `lethal-company` | — |
| 34 | 40 | Helldivers 2 | `helldivers-2` | — |
| 35 | 41 | S.T.A.L.K.E.R. 2 | `stalker-2` | — |
| 36 | 42 | Red Dead Redemption 2 | `red-dead-redemption-2` | — |
| 37 | 43 | Subnautica | `subnautica` | — |
| 38 | 44 | No Man's Sky | `no-mans-sky` | — |
| 39 | 45 | Garry's Mod | `garrys-mod` | — |
| 40 | 46 | Left 4 Dead 2 | `left-4-dead-2` | — |
| 41 | 47 | Team Fortress 2 | `team-fortress-2` | — |
| 42 | 48 | Rust | `rust` | — |
| 43 | 49 | DayZ | `dayz` | — |
| 44 | 50 | Euro Truck Simulator 2 | `euro-truck-simulator-2` | — |
| 45 | 51 | Assetto Corsa | `assetto-corsa` | — |
| 46 | 52 | BeamNG.drive | `beamng-drive` | — |
| 47 | 53 | Hollow Knight | `hollow-knight` | — |
| 48 | 54 | Hades | `hades` | — |
| 49 | 55 | The Binding of Isaac | `the-binding-of-isaac` | — |
| 50 | 56 | Project Zomboid | `project-zomboid` | — |

## Архивный предложенный cover lineup (устарел; не отражает live DB)

Следующий исторический план обложек был составлен до live DB аудита и не должен использоваться как каталог игр:

Любые пути и названия игр в архивном списке ниже — только прежнее предложение. Источником фактической текущей inventory является таблица выше.

| № | Игра | Slug | Канонический файл | Текущий файл в репозитории |
|---:|---|---|---|---|
| 1 | Deadlock | `deadlock` | `public/images/games/deadlock.webp` | — |
| 2 | Terraria | `terraria` | `public/images/games/terraria.webp` | — |
| 3 | Skyrim SE | `skyrim-se` | `public/images/games/skyrim-se.webp` | `skyrim.svg` |
| 4 | Minecraft | `minecraft` | `public/images/games/minecraft.webp` | — |
| 5 | Cyberpunk 2077 | `cyberpunk-2077` | `public/images/games/cyberpunk-2077.webp` | `cyberpunk.svg` |
| 6 | Grand Theft Auto V | `grand-theft-auto-v` | `public/images/games/grand-theft-auto-v.webp` | — |
| 7 | Grand Theft Auto VI | `grand-theft-auto-vi` | `public/images/games/grand-theft-auto-vi.webp` | — |
| 8 | Dota 2 | `dota-2` | `public/images/games/dota-2.webp` | — |
| 9 | Elden Ring | `elden-ring` | `public/images/games/elden-ring.webp` | — |
| 10 | Counter-Strike 2 | `counter-strike-2` | `public/images/games/counter-strike-2.webp` | — |
| 11 | World of Warcraft | `world-of-warcraft` | `public/images/games/world-of-warcraft.webp` | — |
| 12 | Marvel Rivals | `marvel-rivals` | `public/images/games/marvel-rivals.webp` | — |
| 13 | Fortnite | `fortnite` | `public/images/games/fortnite.webp` | — |
| 14 | VALORANT | `valorant` | `public/images/games/valorant.webp` | — |
| 15 | Overwatch 2 | `overwatch-2` | `public/images/games/overwatch-2.webp` | — |
| 16 | PUBG: BATTLEGROUNDS | `pubg-battlegrounds` | `public/images/games/pubg-battlegrounds.webp` | — |
| 17 | ULTRAKILL | `ultrakill` | `public/images/games/ultrakill.webp` | — |
| 18 | Scrap Mechanic | `scrap-mechanic` | `public/images/games/scrap-mechanic.webp` | — |
| 19 | Baldur's Gate 3 | `baldurs-gate-3` | `public/images/games/baldurs-gate-3.webp` | — |
| 20 | The Witcher 3 | `the-witcher-3` | `public/images/games/the-witcher-3.webp` | — |
| 21 | Fallout 4 | `fallout-4` | `public/images/games/fallout-4.webp` | — |
| 22 | Fallout: New Vegas | `fallout-new-vegas` | `public/images/games/fallout-new-vegas.webp` | — |
| 23 | Stardew Valley | `stardew-valley` | `public/images/games/stardew-valley.webp` | — |
| 24 | RimWorld | `rimworld` | `public/images/games/rimworld.webp` | — |
| 25 | Factorio | `factorio` | `public/images/games/factorio.webp` | — |
| 26 | Valheim | `valheim` | `public/images/games/valheim.webp` | — |
| 27 | Palworld | `palworld` | `public/images/games/palworld.webp` | — |
| 28 | Lethal Company | `lethal-company` | `public/images/games/lethal-company.webp` | — |
| 29 | Helldivers 2 | `helldivers-2` | `public/images/games/helldivers-2.webp` | — |
| 30 | S.T.A.L.K.E.R. 2 | `stalker-2` | `public/images/games/stalker-2.webp` | — |
| 31 | Red Dead Redemption 2 | `red-dead-redemption-2` | `public/images/games/red-dead-redemption-2.webp` | — |
| 32 | Subnautica | `subnautica` | `public/images/games/subnautica.webp` | — |
| 33 | No Man's Sky | `no-mans-sky` | `public/images/games/no-mans-sky.webp` | — |
| 34 | Garry's Mod | `garrys-mod` | `public/images/games/garrys-mod.webp` | — |
| 35 | Left 4 Dead 2 | `left-4-dead-2` | `public/images/games/left-4-dead-2.webp` | — |
| 36 | Team Fortress 2 | `team-fortress-2` | `public/images/games/team-fortress-2.webp` | — |
| 37 | Rust | `rust` | `public/images/games/rust.webp` | — |
| 38 | DayZ | `dayz` | `public/images/games/dayz.webp` | — |
| 39 | Euro Truck Simulator 2 | `euro-truck-simulator-2` | `public/images/games/euro-truck-simulator-2.webp` | — |
| 40 | Assetto Corsa | `assetto-corsa` | `public/images/games/assetto-corsa.webp` | — |
| 41 | BeamNG.drive | `beamng-drive` | `public/images/games/beamng-drive.webp` | — |
| 42 | Hollow Knight | `hollow-knight` | `public/images/games/hollow-knight.webp` | — |
| 43 | Hades | `hades` | `public/images/games/hades.webp` | — |
| 44 | The Binding of Isaac | `the-binding-of-isaac` | `public/images/games/the-binding-of-isaac.webp` | — |
| 45 | Project Zomboid | `project-zomboid` | `public/images/games/project-zomboid.webp` | — |
| 46 | ARK: Survival Ascended | `ark-survival-ascended` | `public/images/games/ark-survival-ascended.webp` | — |
| 47 | Mount & Blade II: Bannerlord | `mount-and-blade-2-bannerlord` | `public/images/games/mount-and-blade-2-bannerlord.webp` | — |
| 48 | Hearts of Iron IV | `hearts-of-iron-iv` | `public/images/games/hearts-of-iron-iv.webp` | — |
| 49 | Cities: Skylines II | `cities-skylines-ii` | `public/images/games/cities-skylines-ii.webp` | — |
| 50 | Mobile Legends: Bang Bang | `mobile-legends-bang-bang` | `public/images/games/mobile-legends-bang-bang.webp` | — |

В фактическом каталоге `public/images/games/` находятся `.gitkeep`, `cyberpunk.svg` и `skyrim.svg`. Cover resolver не назначает эти SVG как covers и не формирует URL без существующего поддерживаемого WebP файла.

## Как подключать подготовленные файлы позднее

Текущая проводка находится в `views/index.ejs`, `views/catalog.ejs`, `views/modpack_builder.ejs`, `public/css/style.css`, `public/js/script.js` и `db/database.js`. Этот аудит не создавал изображений и не изменял runtime code.

1. Каталог использует `game.cover_url` и рисует `<img loading="lazy">` только когда URL задан; при ошибке загрузки возвращается типографская заглушка. JS не вызывает загрузку URL-ов обложек, которые отсутствуют.
2. Главные Hero-скриншоты и пять экранов шагов подключены с fallback на прежнюю заглушку. Изображения модов используют `mods.image_url`; без URL в витрине сохраняется wireframe-placeholder.
3. Startup-код `db/database.js` поддерживает только 20 retained game seeds, ограничивает первоначальный каталог 20 строками и проверяет наличие файла `public/images/games/<slug>.webp` перед установкой `cover_url`:

   ```sql
   UPDATE games
   SET cover_url = '/images/games/' || slug || '.webp'
   WHERE cover_url IS NULL OR TRIM(cover_url) = '';
   ```

   Проверка выполняется для каждой существующей записи `games`; отсутствующие файлы и назначенные для них `cover_url` не изменяются. После установки легально подготовленных WebP-файлов адреса заполнит следующий запуск приложения, в том числе production Ubuntu. В рамках текущей задачи `.webp` игровые обложки не добавлены, поэтому источник игровых изображений остаётся пустым до получения файлов с подтверждёнными правами.

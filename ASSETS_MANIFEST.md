# Спецификация визуальных ресурсов HornyHo

Ветка: `redisign`. Манифест описывает слоты сайта. Проводка для будущих игровых обложек и экранов предпросмотра выполнена; автоматическое получение игровых обложек в рамках этого изменения не выполнялось.

## Как читать спецификацию

- Разрешения и вес ниже — рекомендации для новых исходников, а не ограничения существующего backend.
- Для скриншотов интерфейса и обложек предпочтителен `WEBP`; для прозрачной графики — `PNG` или векторный `SVG`.
- В каталоге игр предусмотрены файлы `<slug>.webp`. При подготовке не копируйте существующие JPG под новыми именами: используйте их как исходники для конвертации, если они подходят.
- «Текущий слот» означает, что страница уже содержит изображение, динамическое поле `image_url` или визуальную заглушку, которую можно заменить ресурсом. Отдельно помечены рекомендуемые, но пока не подключённые branding-файлы.

## Аудит страниц и текущих слотов

| Страница / область | Текущие изображения и слоты | Что готовить |
|---|---|---|
| Главная `/` — Hero | Три изображения-предпросмотра с текстовыми fallback и один слот маскота. | Три снимка собственного интерфейса подключены; маскот остаётся текущей CSS-заглушкой до предоставления разрешённого изображения. |
| Главная `/` — витрина модов | До 6 карточек; поле `image_url` отображается при наличии, иначе остаётся CSS-заглушка `MOD SCREENSHOT`. | Использовать изображения самих модов из динамических слотов, не создавать по отдельным именам главной. |
| Каталог `/catalog` | 50 постеров поддерживают необязательный `games.cover_url` для ленты, плиток и строк; без него остаётся типографская заглушка. | 50 портретных обложек из таблицы 2; одна и та же обложка используется во всех режимах. Обложки в этом коммите не получены. |
| Страница игры `/catalog/:gameSlug` | Заголовок, жанры и список модов; обложки игры или модов в текущем шаблоне нет. | Дополнительные изображения не нужны; при будущем добавлении обложки использовать файл игры из таблицы 2. |
| Страница мода `/mods/:id` | Одно основное изображение `mod.image_url`, заглушка 16:9 при отсутствии; изображения похожих модов также берутся из их `image_url`. Отдельной галереи в шаблоне нет. | Один скриншот на мод; он же может использоваться в похожих модах, избранном и после подключения на главной. См. таблицу 1. |
| Сборщик `/modpack` | Один динамический экран-предпросмотр; изображение меняется вместе с активным шагом, при отсутствии файла видна CSS-заглушка. | Пять снимков собственного UI подключены; см. таблицу 1. |
| Профиль `/profile` | Изображение каждого избранного мода берётся из `mod.image_url`; при отсутствии — заглушка 16:9. Карточки сохранённых сборок без обложек. | Повторно использовать изображения модов; отдельные файлы профиля не нужны. |
| Вход, регистрация, сброс пароля | `login.ejs`, `register.ejs`, `forgot_password.ejs`: изображения не выводятся. | Не нужны. |
| Контакты, информация, ошибка | `contacts.ejs`, `generic.ejs`, `error.ejs`: графические узоры реализованы CSS/SVG data URI; иллюстраций нет. | Не нужны. |
| Админка | `admin/dashboard.ejs`: форма загрузки изображения обложки мода. Формат принимает `.jpg`, `.jpeg`, `.png`, `.webp`; при загрузке сервер создаёт имя файла в `public/uploads/`. | Изображения для модов, если загружаются через форму; рекомендуемые параметры в таблице 1. |
| Header / footer | Название HornyHo и монограмма HH — текст/CSS. Favicon link отсутствует. Иконки соцсетей и режимов каталога — существующие SVG. | Иконки не готовить повторно. Опциональные logo/favicon-пути указаны в таблице 1 и не подключены сейчас. |

## Таблица 1 — Бренд, Hero и UI-заглушки

| Целевой путь / имя | Где используется | Формат и пропорции | Рекомендуемый размер и вес | Композиция / статус |
|---|---|---|---|---|
| `public/images/brand/mascot.png` | Стикер маскота в Hero | PNG с прозрачностью, портрет 4:5 | 800×1000 px; до 250 KB | Персонаж целиком, центр, оставить по краям 8–10% прозрачного поля для поворота и белой die-cut обводки. **Не создан и не подключён:** сначала требуется подтвердить права на новый исходник. Существующий `public/images/logo.png` оставлен без копирования и подключения. |
| `public/images/brand/wordmark.svg` | Опциональная замена текстового логотипа в header/footer | SVG, горизонтальный 3:1 | Artboard 1200×400; до 50 KB | Чёткий контраст на тёмном фоне, безопасные поля 5%. Сейчас header/footer используют текст и не запрашивают логотип-картинку. |
| `public/images/brand/favicon.svg` | Опциональная favicon сайта (потребует отдельного подключения) | SVG, 1:1 | Artboard 64×64; до 20 KB | Простая монограмма HH с читаемым силуэтом в малом размере. Сейчас favicon отсутствует. Если нужен raster fallback: `public/images/brand/favicon-32.png` 32×32 и `favicon-180.png` 180×180, PNG. |
| `public/images/hero/window-catalog.webp` | Главная → заднее окно «Каталог игр» | WEBP, 16:9 | 1280×720 px; 43 KB | Снимок собственного каталога из изолированного preview; включает текущие типографские fallback-постеры, не загруженные игровые обложки. |
| `public/images/hero/window-showcase.webp` | Главная → переднее окно «MOD SHOWCASE» | WEBP, 16:9 | 1280×720 px; 45 KB | Снимок собственного каталога в плиточном режиме. |
| `public/images/hero/window-builder.webp` | Главная → заднее окно «Конструктор сборок» | WEBP, 16:9 | 1280×720 px; 41 KB | Снимок собственного экрана сборщика, первый шаг. |
| `public/images/hero/mod-<id>.webp` (динамическое имя, не фиксированный набор) | Главная → до 6 карточек витрины модов | WEBP/JPG/PNG, 16:9 | 1280×720 px; до 500 KB на файл | Готовить только для выбранных модов. У карточек нет фиксированных слотов-файлов: backend хранит путь в `mods.image_url`; слот разделяется со страницей мода, связанными карточками и избранным. |
| `public/uploads/<имя, выдаваемое сервером>` (путь runtime) | `/mods/:id`, похожие моды, профиль → избранное; форма админки | WEBP/JPG/PNG/JPEG, 16:9 | 1280×720 px; целиться в 500 KB или меньше | Один скриншот на мод, без важных деталей у краёв. Через админку сервер сам генерирует имя файла. В upload-коде нет установленного ограничения размера файла; 500 KB — рекомендация, не серверный лимит. |
| `public/images/ui/builder-step-1-game.webp` | `/modpack` → шаг «Игра» | WEBP, 16:9 | 1280×720 px; 42 KB | Снимок собственного UI активного шага. |
| `public/images/ui/builder-step-2-version.webp` | `/modpack` → шаг «Версия» | WEBP, 16:9 | 1280×720 px; 42 KB | Снимок собственного UI активного шага. |
| `public/images/ui/builder-step-3-mods.webp` | `/modpack` → шаг «Моды» | WEBP, 16:9 | 1280×720 px; 41 KB | Снимок собственного UI активного шага. |
| `public/images/ui/builder-step-4-install.webp` | `/modpack` → шаг «Установка» | WEBP, 16:9 | 1280×720 px; 42 KB | Снимок собственного UI активного шага. |
| `public/images/ui/builder-step-5-save.webp` | `/modpack` → шаг «Сохранение» | WEBP, 16:9 | 1280×720 px; 42 KB | Снимок собственного UI активного шага. |
| — | Игровые моды, auth, контакты, FAQ/about/privacy, error/empty states, admin lists | — | — | В текущей разметке нет самостоятельных image slots. Фоны и wireframe/empty-state иллюстрации сделаны CSS-градиентами, data URI и текстом; дополнительных файлов для них не готовить. |

### Уже существующие ресурсы в `public/images/`

| Файл | Текущие параметры | Наблюдение |
|---|---:|---|
| `public/images/logo.png` | 232×210 px, 81 KB | Уже существующий PNG-маскот с прозрачным фоном. Также указан backend как запасное `image_url` для новых модов. Не перемещать и не дублировать без отдельного согласования. |
| `public/images/hero-sfw.jpg` | 1024×576 px, 957 KB | Существующее изображение 16:9; сейчас шаблоны его не подключают. Проверить пригодность содержимого перед повторным использованием. |
| `public/images/hero-nsfw.jpg` | 1280×720 px, 50 KB | Существующее изображение 16:9; сейчас шаблоны его не подключают. Проверить пригодность содержимого перед повторным использованием. |
| `public/images/icons/` | 9 SVG-файлов | `columns.svg`, `discord.svg`, `down-arrow.svg`, `github.svg`, `grid-square.svg`, `grid-view.svg`, `list-view.svg`, `plus.svg`, `telegram.svg`. Уже используются в интерфейсе; новые копии не нужны. |
| `public/images/games/` | 7 JPG-файлов | Существующие игровые изображения перечислены отдельно в таблице 2. |

## Таблица 2 — 50 игровых обложек

Канонический будущий файл для каждого slug — `public/images/games/<slug>.webp`. Исходник портретный 3:4, рекомендуемое разрешение 600×800 px (минимум) или 750×1000 px, вес до 350 KB. Центральная безопасная зона — не менее 70% ширины: лицо, название и логотип держать ближе к центру, не у самого края. В ленте используется косой клип, поэтому композиция должна оставаться понятной и после срезания углов; плитки могут обрезать края при `object-fit: cover`.

| № | Игра | Slug | Канонический файл | Уже найденный файл в репозитории |
|---:|---|---|---|---|
| 1 | Deadlock | `deadlock` | `public/images/games/deadlock.webp` | `deadlock.jpg` (640×960) |
| 2 | Terraria | `terraria` | `public/images/games/terraria.webp` | `terraria.jpg` (695×1043) |
| 3 | Skyrim SE | `skyrim-se` | `public/images/games/skyrim-se.webp` | `skyrim-se.jpg` (667×1000); также есть `skyrim.jpg` |
| 4 | Minecraft | `minecraft` | `public/images/games/minecraft.webp` | `minecraft.jpg` (720×1080) |
| 5 | Cyberpunk 2077 | `cyberpunk-2077` | `public/images/games/cyberpunk-2077.webp` | `cyberpunk-2077.jpg` (1004×1506); также есть `cyberpunk.jpg` |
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

В текущей папке игр лежат 7 JPG: пять соответствуют slug-каталогу, два дополнительных имени — варианты тех же Skyrim/Cyberpunk-постеров. Это не означает, что JPG уже подключены к страницам. Для будущего стандарта WebP выберите по одному исходнику для `skyrim-se` и `cyberpunk-2077`; дополнительные копии `skyrim.jpg` и `cyberpunk.jpg` не нужны, если визуально это те же изображения.

## Как подключать подготовленные файлы позднее

Проводка выполнена в `views/index.ejs`, `views/catalog.ejs`, `views/modpack_builder.ejs`, `public/css/style.css`, `public/js/script.js` и `db/database.js`. Восемь UI-скриншотов созданы из собственного EJS preview с тестовыми данными, без подключения/чтения `db/modforge.db`; они не содержат фактических обложек игр.

1. Каталог использует `game.cover_url` и рисует `<img loading="lazy">` только когда URL задан; при ошибке загрузки возвращается типографская заглушка. JS не вызывает загрузку URL-ов обложек, которые отсутствуют.
2. Главные Hero-скриншоты и пять экранов шагов подключены с fallback на прежнюю заглушку. Изображения модов используют `mods.image_url`; без URL в витрине сохраняется wireframe-placeholder.
3. Startup-код `db/database.js` проверяет наличие файла `public/images/games/<slug>.webp` и идемпотентно задаёт соответствующий `cover_url`:

   ```sql
   UPDATE games
   SET cover_url = '/images/games/' || slug || '.webp'
   WHERE cover_url IS NULL OR TRIM(cover_url) = '';
   ```

   Проверка выполняется для каждой существующей записи `games`; отсутствующие файлы и назначенные для них `cover_url` не изменяются. После установки легально подготовленных WebP-файлов адреса заполнит следующий запуск приложения, в том числе production Ubuntu. В рамках текущей задачи `.webp` игровые обложки не добавлены, поэтому источник игровых изображений остаётся пустым до получения файлов с подтверждёнными правами.

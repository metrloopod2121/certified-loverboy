## Photo cards and device theme

- Replaced the animated overlapping deck with a native vertical list of opaque, consistently sized cards.
- Added locally served WebP cover photographs for 32 public venues, with source links on the cards and a source inventory in docs/place-photo-sources.md.
- Photos remain visible on the right, with a dark gradient and masked blur under the smaller left-aligned text. Metro-line colors remain visible.
- The canvas follows prefers-color-scheme, using pure white or pure black. Telegram frame colors follow the same media query and update when it changes.
- Verified all 32 image responses, fixed card sizes, non-overlapping geometry, live theme changes, search and forms at 320/390 px.

## Collection refinements

- Removed focus outlines and colored rings from text fields. Keyboard focus on buttons and links retains a neutral outline.
- Restored colored metro-line dots in collection cards.
- Halved mobile side margins, reduced card height from 208 to 180 px, and increased surface opacity.
- Card stacking now follows collection order and stays fixed during scroll. Removed the center-dependent layer and content switches.
- Widened the icon dock by approximately 30%.

## Glass interface preview

- Replaced the saved-place list with a native scrolling deck of upright glass cards. Scale and opacity follow scroll position without React updates on each frame. Reduced motion keeps card scale fixed.
- Added inline place search and a compact icon dock with pink/yellow controls. Kept tags, metro, sorting, creation, and admin file import.
- Adopted the system sans-serif font and dark surfaces. Refined input spacing and removed decorative form surfaces.
- Map controls float over the map with blurred safe areas. Markers open a compact expandable sheet. Disabled map rotation while retaining pan and pinch zoom.
- Verified production build and mobile browser flows using synthetic data. Telegram touch gestures still need an on-device check.

# Changelog

Для контекста между сессиями (Claude Code + Codex работают в одном репо параллельно). Пиши сюда, когда делаешь что-то нетривиальное — особенно смену модели данных или архитектурных решений.

## 2026-10-18

**Отключена ежедневная usage-сводка в Telegram**
- На production выключен `certified-loverboy-usage-monitor-daily.timer`.
- Почасовой монитор остаётся включён: он обновляет кэш для `/usage` и отправляет сообщение
  только при превышении порогов здоровья сервиса или квот.
- Событийная аналитика других пользователей, уведомления о `/start` и команда `/usage`
  продолжают работать. Действия `ADMIN_TG_ID` по-прежнему исключаются из всех analytics sinks.

## 2026-07-28 (14)

**Карта: убрал Leaflet, перешёл на нативный MapLibre GL — чинит лаги и залипание тачей**
- Жалоба: карта подтормаживает при перетаскивании, а после зума пальцы нужно полностью отпустить, прежде чем драг снова заработает. Причина — архитектура: Leaflet рулил жестами (драг/pinch), а поверх через `@maplibre/maplibre-gl-leaflet` был натянут WebGL-рендер MapLibre, который Leaflet синхронно дёргал на каждый тик движения (дорого на слабом железе/WebView Telegram); плюс у самого Leaflet известная проблема с переходом из pinch-zoom обратно в drag без полного сброса тачей.
- Переписал `LeafletMap.tsx` → `PlacesMap.tsx` и `LocationPicker.tsx` на `maplibre-gl` напрямую, без Leaflet-прослойки вообще — один движок, свой отполированный обработчик жестов вместо двух конфликтующих. `mapInternals.tsx` и `leaflet-theme.css` (→ `map-theme.css`) обновлены под нативный API MapLibre (`[lng, lat]` вместо `[lat, lng]`, DOM-элементы вместо divIcon, классы `.maplibregl-*` вместо `.leaflet-*`).
- Заодно попап теперь строится через DOM API, а не `.setHTML()` со строкой — раньше это была JSX (авто-экранирование), при прямом переносе на HTML-строку без этого нюанса могла вылезти инъекция через пользовательские поля.
- Портировал в `PlacesMap.tsx` `normalizeMetroValue()` для строки метро в попапе — эта нормализация была добавлена параллельной сессией в старый `LeafletMap.tsx` уже после того, как я от него ответвился.
- `leaflet`/`react-leaflet`/`@maplibre/maplibre-gl-leaflet`/`@types/leaflet` намеренно оставлены в `package.json` неиспользуемым хвостом — без `node_modules` в песочнице не на чем перегенерировать `package-lock.json`, а рассинхрон лока сломал бы `npm ci` на деплое. Почистить отдельно там, где можно прогнать `npm install`.

## 2026-07-28 (13)

**Loading captions: фразы под blob loader больше не накладываются**
- `LoadingCaptions` больше не меняет текст прямо внутри fading `<p>`: сначала гасит текущую
  фразу, затем на короткий blank-frame очищает текст, и только потом показывает следующую.
- Caption находится в фиксированном `overflow-hidden` контейнере `h-[2.8em] w-[min(84vw,340px)]`,
  чтобы длинная предыдущая строка не вылезала по краям при переходе на короткую.
- Таймеры fade/blank теперь чистятся при unmount, чтобы Telegram WebView не ловил stale updates
  от старого timeout.

## 2026-07-28 (12)

**Storage add flow: панель плюса схлопывается после add/import/cancel**
- В `StorageScreen` добавлен общий `collapseAddFlow()`: закрывает add-панель и чистит временный
  link input/error.
- Ручное добавление и cancel формы теперь используют тот же collapse helper.
- После успешного link/file parse add-панель сразу закрывается, остаётся только `ImportReviewSheet`
  с найденными местами.
- Закрытие review sheet, skip последнего draft'а и сохранение imported draft больше не возвращают
  пользователя к жёлтому блоку добавления по ссылке.

## 2026-07-28 (11)

**Metro normalization: Telegram hashtag/prefix мусор больше не попадает в станцию**
- Добавлен `normalizeMetroValue()` в `metro.ts`: чистит `метро`, `м.`, `станция метро`,
  `ст.м.`, `#метроМаяковская`, кавычки/underscores и повторные префиксы, но не ломает
  явные `МЦД-1`/`МЦК` маркеры.
- AI-decoder (`cloudflareAi.ts`), link import (`socialImport.ts`, `/api/date-ideas/from-link`),
  file/markdown import, create/update API и Telegram approve callback теперь нормализуют `metro`
  перед draft/preview, tag-dedupe и записью в `Location`.
- `metroStations()` теперь возвращает уже очищенные станции, поэтому существующие грязные строки
  вроде `метро Маяковская` не ломают фильтры/цвет линии в Storage/Map.
- Place detail, map popup, edit-form input и markdown export показывают/отдают нормализованное
  значение, даже если старая запись в базе была создана до фикса.

## 2026-07-28 (10)

**Import review sheet: actions не вылезают, ссылки аккуратнее**
- В `ImportReviewSheet` убраны три текстовые кнопки в один ряд. Теперь delete/edit — круглые
  icon-only кнопки слева, а `Добавить` — единственная текстовая flex-кнопка справа, поэтому
  actions не вылезают за экран на узком iPhone.
- Ссылки в карточке draft'а больше не рисуются inline raw URL. Каждая ссылка — full-width row:
  одинаковая круглая icon-cell с `LinkIcon`, title (`Instagram`/`Telegram`/host) и аккуратно
  обрезанный URL/subtitle.
- Размер link icons в review sheet выровнен, длинные Instagram/Telegram/site URLs больше не
  растягивают карточку.

## 2026-07-28 (9)

**Reminder UI: пресеты через нативный select**
- В `DateIdeaForm` пять reminder presets больше не рисуются маленькими плашками-кнопками.
- При включённом тумблере "Напоминание" теперь показывается один нативный `<select>` с
  `appearance-auto`, как в выборе языка профиля. На iPhone это открывает системный picker и
  не ломает текст на узких плашках.
- Логика сохранения не менялась: select выбирает offset, `reminderAt` всё так же вычисляется
  как `eventStartsAt - offset`.

## 2026-07-28 (8)

**Reminder UI: отдельный блок и пресеты вместо ручной даты/времени**
- `DateIdeaForm`: блок "Напоминание" вынесен из карточки "Дата (опционально)" в отдельную
  карточку сразу под ней.
- Вместо ручного выбора даты/времени reminder теперь выбирается одним из пяти пресетов:
  "За 15 мин", "За час", "За 6 часов", "За день", "За 2 дня".
- Модель/API не менялись: сохраняется тот же абсолютный `reminderAt`, он вычисляется на клиенте
  как `eventStartsAt - selectedOffset`.
- Для reminder теперь обязательны дата и время события: без времени относительные варианты вроде
  "за 15 мин" считаются неоднозначными.
- При редактировании существующего reminder форма пытается восстановить выбранный пресет по
  разнице между `eventStartsAt` и `reminderAt`; если точного совпадения нет, используется дефолт
  "За час".
- Client analytics allowlist расширен событием `place_form_reminder_offset_selected`.

## 2026-07-28 (7)

**Timed event reminders: UI + server delivery**
- В `DateIdea` добавлены nullable `reminderAt` / `reminderSentAt` и индекс
  `DateIdea_reminderSentAt_reminderAt_idx`; миграция `20260728170000_add_event_reminders`.
- `DateIdeaForm` внутри секции "Дата (опционально)" получил блок "Напоминание": текст слева,
  тумблер справа, при включении раскрываются compact native date/time поля. Сохранение требует
  дату события, дату+время напоминания и не принимает напоминание в прошлом.
- `POST /api/date-ideas` и `PATCH /api/date-ideas/[id]` сохраняют `reminderAt` только под тем же
  events gate, что и `eventStartsAt/eventEndsAt`; при изменении времени напоминания
  `reminderSentAt` сбрасывается, чтобы новое время могло отправиться.
- Добавлен `scripts/sendReminders.mjs` и npm script `reminders:send`: разовый серверный проход
  ищет due reminders, отправляет HTML-сообщение пользователю в Telegram с краткими деталями
  события и Web App кнопкой на `/place/<id>`, затем пишет `reminderSentAt`.
- Добавлены `deploy/certified-loverboy-reminders.service/.timer`; `scripts/deploy.sh` теперь
  копирует их в `/etc/systemd/system/`, делает `daemon-reload` и включает timer после деплоя.
  Emergency stop: `REMINDERS_ENABLED=0` или `systemctl disable --now certified-loverboy-reminders.timer`.
- Client analytics allowlist расширен событием `place_form_reminder_toggled`; server reminder
  script пишет `reminder_sent` / `reminder_failed` в SQLite analytics для не-admin пользователей.
- Проверки: `npx prisma generate`, `npm run lint`, dry-run reminder script на временной SQLite
  базе (`CLB_REMINDERS_DRY_RUN=1`), `npm run build`.

## 2026-07-28 (6)

**Import source links: Telegram/Instagram source сохраняется в Links**
- Mini App `/api/date-ideas/from-link`: при импорте Telegram post link или Instagram reel/post source URL теперь автоматически добавляется в `PlaceLink` с label `Telegram`/`Instagram`.
- Mini App больше не кладет Instagram/Telegram source URL в `Location.url`, если mapUrl не найден. `Location.url` остается только для карты; для Yandex Maps source URL по-прежнему используется как map link локации.
- Bot webhook: для bare Telegram post link, Instagram link и публичного channel forward source URL добавляется в `idea.links` независимо от того, нашлась ли отдельная ссылка на карту.
- Дедуп ссылок вынесен в общий `appendPlaceLink()`, чтобы source link не дублировался с уже найденными `otherLinks`.

**Event date badge: градиент стал бледнее**
- `eventBadgeColors` в `ui.ts` переведен с плотного neon pink/blue (`#ff8fe1 → #7ddcff`) на более светлый pastel pink/blue (`#ffd2f1 → #c8f2ff`).
- Тень у date badge ослаблена, чтобы плашка даты события не была самым темным/тяжелым элементом на карточке.

**Metro/MCD dots: МЦД и МЦК показываются кольцом**
- `metro.ts` расширен с обычного метро до rail/metro lookup: добавлены МЦД-1/2/3/4 и полный список МЦК, включая `Сколково` на МЦД-1.
- Для МЦД/МЦК `metroLineTone()` теперь возвращает не заливку, а ring marker: цветная обводка линии + белый центр. Обычные станции метро остаются залитыми кружками.
- Цвета: `Сколково`/МЦД-1 — оранжевое кольцо, МЦД-2 — розовое, МЦД-3 — рыже-красное, МЦД-4 — зелёное, МЦК — красное.
- `metroPastelTone()` теперь тоже понимает МЦД/МЦК, поэтому карточки с уникальными МЦД-станциями больше не падают в случайный pastel fallback.

**Place detail: ссылки читаются как кликабельные блоки**
- В деталке места убран явный текст "Открыть ссылку" под локацией: если у локации есть map URL, кликабельной стала вся плашка адреса.
- У кликабельной локации и обычных `PlaceLink` справа теперь стоит `ArrowUpRight`, чтобы было понятно, что tap откроет внешнюю ссылку.
- Раздел "Ссылки" больше не выглядит как обычная белая плашка с текстом: каждая ссылка стала отдельным full-width row с иконкой, подписью/хостом и стрелкой справа.

**Форма редактирования: меньше текстового шума**
- В `DateIdeaForm` секция события теперь называется "Дата (опционально)"; длинная подсказка про разовое мероприятие и подпись "Начало" убраны.
- Над нативными date/time полями больше не рисуются отдельные лейблы "Дата" и "Время"; поля получили compact placeholder/aria-label и остались в адаптивной сетке без переполнения.
- Заголовок секции локаций теперь просто "Локации", без счетчика в скобках.
- Действия для карты стали компактными кнопками "Из ссылки" / "На карте" в две равные колонки, чтобы текст не переносился на две строки.
- Состояние выбранного пина больше не выглядит как пара кнопок: осталась status-плашка "Пин выбран" и отдельная маленькая icon-кнопка очистки.
- Подпись под полем тегов про `date` убрана из UI; правило осталось только во внутреннем import prompt для AI-парсинга.

**Place detail actions: кнопки закреплены внизу**
- На `/place/[id]` кнопки "Удалить" и "Редактировать" убраны из верхней части контента и вынесены в нижнюю панель экрана; удаление слева, редактирование справа.
- Нижняя панель живёт вне scroll-content, с safe-area padding и blur/background, чтобы действия были доступны внизу экрана и не забивали описание места.

**Event/metro colors: neon pink-blue для событий, насыщенные точки метро**
- Gold/coral у event badge и `eventCardGlow` убраны: актуальная палитра события — светлый neon pink → blue, без жёлтого/золотого и без rainbow.
- `pillBlue` и countdown badge стали чуть ярче в синюю neon-сторону, но остались полупрозрачными, чтобы не ломать общий pastel UI.
- Основные `--metro-*` токены стали насыщенными цветами веток; `--metro-*-pale` фоны карточек оставлены пастельными. В Storage dot метро увеличен до `size-2.5` и получил white ring/shadow, чтобы не сливаться с фоном.

**Карточки Storage разгружены: edit/delete переехали в деталку**
- Из карточек в Ideas Storage убраны кнопки редактирования и удаления; карточка теперь ведёт в `/place/[id]`, а на самой карточке остаётся только быстрый переход на карту, если есть координаты.
- `PlaceDetailScreen` получил действия "Редактировать" и "Удалить": редактирование открывает существующий `DateIdeaForm` прямо на экране деталей, удаление вызывает существующий `DELETE /api/date-ideas/[id]` и возвращает на список.
- Analytics allowlist расширен под новые detail events (`place_detail_edit_opened`, `place_detail_delete_clicked`) и несколько уже отправлявшихся client events формы/карты, которые раньше могли получать 400.

**Карточки событий: ярче, с countdown до события**
- Event-карточка тогда стала чуть ярче в рамках тёплой coral/gold палитры; актуальная версия выше убрала gold и перешла на neon pink-blue.
- Event-теги (`pillBlue`) усилены до мягкого неоново-синего: более заметные фон/ring/shadow, но с прозрачностью, чтобы не выбиваться из общего pastel UI.
- В Storage справа от date badge добавлен countdown: если до события больше 24 часов, показываем дни и часы; если меньше 24 часов, часы и минуты. Прошедшие события countdown не показывают.

**Форма события: дата/время больше не переполняют карточку**
- В `DateIdeaForm` start/end date+time переведены с жёсткого `grid-cols-2` на адаптивную сетку: на узких экранах поля становятся в одну колонку, на ширине от 380px время занимает компактную фиксированную колонку `7.75rem`.
- Для нативных `date`/`time` inputs добавлен отдельный compact style без лишней ширины общего `input`, с `min-w-0`, `max-w-full`, `appearance-none` и явным light color-scheme. Это закрывает переполнение/наложение в форме редактирования на мобильном Telegram/WebKit.

**Карточки событий: убрана rainbow/holo палитра**
- У event-бейджа и внутренней подсветки event-карточки убран третий teal-стоп: визуал тогда стал coral → gold, без ощущения радуги. Актуальная версия выше заменила gold на pink-blue.
- Градиент сохранён, но он работает как один тёплый deadline-акцент, а не отдельная multicolor-система.

## 2026-07-28 (5)

**Карточки событий: внутренний источник света вместо внешнего glow**
- `eventCardGlow` теперь не рисует подсветку за карточкой: у event-карточки полупрозрачная glass-поверхность и radial-gradient как источник света в центре.
- Свет клипается внутри `rounded-[22px]` через `overflow-hidden`, поэтому цвет не выходит за края карточки и не выглядит как отдельная внешняя обводка.
- Бейдж даты, синие event-теги и логика сортировки событий не менялись.

**Палитра: выровнял насыщенность жёлтого и оранжевого**
- `--app-yellow` приглушён, `--app-coral` усилен в сторону более уверенного тёплого оранжевого; оранжевая и жёлтая ветки метро тоже выровнены по насыщенности.
- Event-бейдж и внутренний свет event-карточки сначала переводились в coral/gold/teal, но актуальная версия выше убрала teal, чтобы не было rainbow/holo ощущения.

## 2026-07-28 (4)

**Карточки событий: убрана левая градиентная полоса**
- Убрана вертикальная "неоновая" лента `eventStripe` слева у event-карточки в Ideas Storage.
- `eventCardGlow` тогда рисовал мягкую полупрозрачную подсветку за всей карточкой через `before`-слой по контуру, без сдвига контента и без визуального акцента только слева. В актуальной версии выше внешний glow заменён внутренним radial-gradient.
- Плашка с датой и синие event-теги сохранены, менялся только общий контур карточки.

**Отдельный визуальный язык для карточек событий (дедлайн) — ярче, заметнее среди обычных мест**
- Плашка с датой (`eventBadgeColors` в `ui.ts`) стала градиентным "холо" чипом (розовый → фиолетовый → бирюзовый) с мягким свечением и белым `ring` вместо плоского чёрного/кораллового фона — общий стиль переиспользуется в карточке Storage, на экране места и в review sheet импорта.
- Сама карточка события в Ideas Storage: вместо плоской заливки `--app-coral` — светлый `--app-surface` фон + цветное "неоновое" свечение (`eventCardGlow`, один составной `shadow-[...]`, т.к. два отдельных `shadow-[...]` класса на одном элементе не суммируются, а перебивают друг друга — это заметил и поправил сразу). Первая версия ещё добавляла вертикальную градиентную полосу-ленту слева; текущая версия выше её убрала.
- Теги на карточке события — синий `pillBlue` вместо стандартного розового `pill`, тоже на всех трёх поверхностях (Storage, деталка места, review sheet).

## 2026-07-28 (3)

**Геокодинг адреса текстом (Nominatim) + кнопка "показать на карте" с карточки**
- `src/lib/nominatim.ts::geocodeAddress()` — бесплатный форвард-геокодинг через OpenStreetMap Nominatim, без ключа. Подключён последним фолбэком в `parsePostTextMulti()`: если у распарсенного места нет ни `mapUrl`, ни голой пары координат в тексте, но модель извлекла текстовый `address` — геокодим его (с биасом на Москву/RU). Осознанно не Yandex Geocoder: у него даже в бесплатной лицензии запрет на постоянное хранение координат в своей базе (только кэш ~30 дней) — см. обсуждение в CHANGELOG выше, у Nominatim (ODbL) такого ограничения нет.
- На карточке в Ideas Storage появилась кнопка "показать на карте" (иконка карты, рядом с редактированием/удалением) — видна только если у места есть координаты хотя бы в одной локации (если их несколько, берём первую). Клик уводит на `/map?focus=<locationId>`.
- `MapScreen` читает `?focus=` из `window.location.search` (не `useSearchParams` — эта штука на кастомном форке Next.js по AGENTS.md, решил не связываться с его особенностями вокруг Suspense у этого хука) и передаёт id дальше в `LeafletMap`. Новый компонент `FocusMarker` (в `mapInternals.tsx`) через `useMap()` долетает (`flyTo`, zoom 16) до нужного маркера и открывает его попап, как только маркеры (свой отдельный fetch, асинхронный) подгрузятся — сработает один раз на переданный id, дальнейшее ручное панорамирование не перебивает.

## 2026-07-28 (2)

**Аналитика больше не считает и не шлёт уведомления про действия самого админа**
- `trackEvent()` теперь сразу выходит, если `telegramUserId === ADMIN_TG_ID` — ни один sink (SQLite, JSONL, Telegram DM) не срабатывает. Раньше собственное тестирование в приложении/боте засоряло аналитику и прилетало личным сообщением самому себе; аналитика должна показывать только действия остальных пользователей.
- Правка в одном месте покрывает и бота, и мини-апп — `POST /api/analytics` тоже вызывает `trackEvent()`.

**Мелкие UI-фиксы: выравнивание кнопок карточки и переполнение полей события**
- Заголовок карточки (`items-start` → `items-center`) — кнопки редактирования/удаления были прижаты к верху карточки вместо центрирования по строке заголовка.
- Инпуты `type="date"`/`type="time"` в секции события получили `min-w-0` — без него grid-ячейка не давала нативному инпуту сжаться до ширины колонки (grid-элементы по умолчанию `min-width: auto`), из-за чего поле вылезало за пределы карточки на некоторых мобильных браузерах.

## 2026-07-28

**Мини-апп: Link-таб теперь принимает не только Яндекс.Карты, но и Instagram reel/post, и Telegram post**
- Раньше `/api/date-ideas/from-link` умел только Yandex Maps и всегда возвращал ровно один draft. Переписал: сервер сам определяет тип ссылки (`findYandexMapsLink`/`findInstagramLink`/`findTelegramPostLink`, тот же приоритет, что у бота) и роутит на `parseYandexMapsLink`/`parseInstagramLink`/`fetchTelegramPostText`+`parsePostTextMulti` — тот же код, что уже год как проверен в боте, никакого дублирования логики.
- Instagram в мини-аппе под тем же pilot-гейтом, что в боте — вынес `instagramImportAllowed()` из `webhook/route.ts` в общий `src/lib/instagramFeature.ts` (тот же паттерн, что `eventsFeature.ts`), чтобы не плодить вторую копию гейта.
- Ответ роута стал `{ items: DateIdeaInput[] }` вместо одного объекта — Instagram/Telegram-пост может упоминать несколько мест сразу. `ImportReviewSheet` уже умела рисовать список drafts (раньше только для file-import), просто расширил её тип `ReviewItem.parsed` с урезанного `ParsedDateIdea` до полного `DateIdeaInput`, чтобы события (`eventStartsAt`/`eventEndsAt`) тоже доезжали до review sheet, а не терялись по пути.
- `findInstagramLink`/`findTelegramPostLink` переехали из `socialImport.ts` (там `node:child_process`, Cloudflare AI, Brave — тяжёлые серверные зависимости) в `coords.ts` (чистые regex, без зависимостей) — по той же причине, по которой там уже жил `findYandexMapsLink`: клиентское поле ввода ссылки в Storage должно уметь чистить вставленный текст до голой ссылки, не утягивая серверный код в клиентский бандл. `socialImport.ts` реэкспортирует обе функции для существующих серверных импортёров.
- В`from-link` теперь тоже прокидывается `eventsFeatureEnabled()` — событие, найденное в Instagram/Telegram-посте через мини-апп, сохраняется так же, как через бота.
- Копия Link-таба обновлена («Вставь ссылку на Яндекс.Карты, рилс/пост из Instagram или пост из Telegram»), добавлен `unsupportedLinkError` для случая, когда вставленный текст вообще не похож ни на одну из трёх ссылок.

## 2026-07-27 (6)

**Временные события (пилот, только ADMIN_TG_ID) — концерт/спектакль/турнир с конкретной датой**
- Решили не заводить отдельную сущность — просто два nullable поля на `DateIdea`: `eventStartsAt`/`eventEndsAt` (`DateTime?`). Оба `null` — обычное место, `eventStartsAt` задан — это разовое событие. Время ровно в полночь трактуется как «время неизвестно», а не буквально полночь — сознательное упрощение для личного трекера (см. `formatEventWhen()` в `i18n.ts`).
- Пилотный гейт `eventsFeatureEnabled()` (`src/lib/eventsFeature.ts`, тот же паттерн, что у Instagram-пилота) — всегда включено для `ADMIN_TG_ID`, остальным нужен `EVENTS_FEATURE_ENABLED="1"`. Проверяется на каждом пути записи (`POST/PATCH /api/date-ideas(/[id])`, approve-callback бота) И на этапе парсинга — промпт с полями события вообще не предлагается модели для не-пилотных пользователей, а не просто отбрасывается после.
- Ручное добавление: `DateIdeaForm` показывает секцию «Событие» (нативные date+time инпуты, конец можно указать только после начала) — только если `/api/me` вернул `features.events: true`.
- Импорт: промпт `cloudflareAi.ts` (только multi-place, используется для Telegram-постов и Instagram — на Яндекс.Карты не распространяется, у листинга заведения не бывает разовой даты) просит `eventStartDate/Time` + `eventEndDate/Time` отдельными строками (YYYY-MM-DD / HH:MM), с явным «сегодня — такое-то число» в промпте, чтобы модель считала относительные даты («завтра», «в эту пятницу»), и явным запретом путать разовое мероприятие с постом про постоянное заведение, где дата просто мелькает мимоходом (акция «до 5 марта», часы работы, «открылись в 2015»). `socialImport.ts` собирает эти строки в ISO-момент.
- UI: в Ideas Storage место с будущим `eventStartsAt` всегда всплывает в начало списка (ближайшее — первым), независимо от выбранной сортировки; прошедшее событие просто возвращается в обычный сорт. Значок «Когда» (иконка календаря + `formatEventWhen()`) на карточке и на экране деталей места.

## 2026-07-27 (5)

**«Получить локацию по ссылке» теперь заполняет ещё адрес и метро**
- Прошлый патч чинил только координаты (фетч страницы без ИИ). Апгрейднул `/api/date-ideas/resolve-map-link` до полноценного `parseYandexMapsLink()` (тот же путь, что уже используется в `/api/date-ideas/from-link` и боте) — теперь возвращает ещё `address`/`metro`, вытащенные ИИ из текста страницы. Раз теперь реально используется Cloudflare AI (и при необходимости Brave-фолбэк), роут списывает `ImportQuota` наравне с остальным AI-импортом — раньше был бесплатным чистым фетчем координат.
- На клиенте: заполняет адрес/метро, только если поля ещё пустые — никогда не перетирает то, что пользователь уже вписал сам. Ошибка лимита теперь тоже показывается прямо у поля (текст с сервера), а не общим «не удалось прочитать координаты».

## 2026-07-27 (4)

**«Получить локацию по ссылке» не находила координаты у реальных ссылок**
- Кнопка, добавленная прошлым патчем, парсила координаты чисто на клиенте — регэксп по `@lat,lng` / `?ll=` / `?pt=` / голой паре чисел в самой ссылке. Реальный шаринг-линк с приложения Яндекс.Карт (вида `.../org/<slug>/<id>?si=...`) координат в URL не содержит вообще — они есть только на самой странице (data-атрибут / JS-объект), поэтому кнопка всегда говорила "не удалось прочитать координаты", хотя ссылка абсолютно корректная.
- Новый `resolveYandexMapsCoordinates()` в `socialImport.ts` — переиспользует существующий `fetchYandexPage()` (тот же код, что уже работает в AI-импорте через бота и `/api/date-ideas/from-link`), но БЕЗ LLM-вызова, без Brave-фолбэка и без списания `ImportQuota` — просто фетчит страницу и читает координаты из HTML. Новый роут `POST /api/date-ideas/resolve-map-link` (авторизация обязательна, чтобы сервер не стал открытым прокси для фетча произвольных URL) отдаёт `{lat, lng}`.
- Кнопка теперь: сначала пробует локальный парсинг (мгновенно, для ссылок вида `@lat,lng`), и только если не нашла — идёт на сервер за координатами со страницы (с состоянием "Читаю…" на кнопке, пока ждёт ответ).

## 2026-07-27 (3)

**Форма места: убрали авто-парсинг ссылки на каждый ввод, добавили кнопку**
- Поле «Yandex Maps link» в `DateIdeaForm` парсило координаты на каждый `onChange` — при вставке шаринг-блока Яндекс.Карт («Название / Адрес / Ссылка») это сразу давало красную ошибку «только Яндекс.Карты», не дав пользователю дочитать, что вообще произошло, да ещё и не выделяя саму ссылку. Разделили на два действия: (1) вставка/ввод текста теперь сама схлопывает блок до голой ссылки (`findYandexMapsLink`, тот же фикс, что раньше сделали для поля импорта на Ideas Storage), без валидации на лету; (2) разбор ссылки в координаты — отдельная кнопка «Получить локацию по ссылке», нажал — получил чёткий результат (успех/ошибка/нет координат), а не мгновенный вердикт на середине вставки.
- На сабмите форма всё равно валидирует ссылку заново (`resolveMapsLink`), даже если кнопку не нажимали — так что невалидный текст не может тихо просочиться в `location.url`, просто теперь ошибка не выскакивает раньше времени.

## 2026-07-27 (2)

**Исправлен REST payload транскрипции Instagram-аудио**
- Workers AI Whisper принимает поле `audio` как Base64-строку; пилот ошибочно отправлял
  массив отдельных байтов и получал HTTP 400 на каждом рилсе. `transcribeAudio()` теперь
  кодирует аудио в Base64 и пишет ограниченный текст ошибки Cloudflare в journal.

**Импорт места по ссылке на Instagram-рилс/пост (пилот, только для ADMIN_TG_ID)**
- Бот теперь понимает голую ссылку `instagram.com/reel|reels|p|tv/...` как отдельный источник импорта, наравне с Яндекс.Картами/постом Telegram. У Instagram нет дружелюбной публичной точки вроде og:meta Яндекса или embed-страницы t.me — подпись под постом почти всегда обрезана или вообще недоступна без логина, зато большинство рилсов про заведения — это именно голос за кадром ("зашли, взяли вот это..."), поэтому основной сигнал — транскрипция звука, а не текст страницы.
- Пайплайн: `yt-dlp` скачивает и сразу вырезает аудио-дорожку (`socialImport.ts::fetchInstagramTranscript`) → `cloudflareAi.ts::transcribeAudio()` шлёт байты в Workers AI Whisper (`CLOUDFLARE_WHISPER_MODEL`, дефолт `@cf/openai/whisper-large-v3-turbo`) → транскрипт + best-effort подпись (og:description, если доступна) идут через уже существующий `parsePostTextMulti` — отдельного LLM-промпта не понадобилось, задача та же, что и для поста Telegram-канала.
- `yt-dlp`/`ffmpeg` — системные бинарники, НЕ npm-зависимости, разовая установка на сервере (см. `docs/RESTORE.md`). Без них фича просто всегда возвращает "не смог разобрать", ничего не роняет.
- Пилотный гейт: `instagramImportAllowed()` в `webhook/route.ts` — всегда включено для `ADMIN_TG_ID`, всем остальным нужен явный флаг `INSTAGRAM_IMPORT_ENABLED="1"`; без флага — вежливое сообщение "пока тестируется" плюс analytics-событие `instagram_import_gated`, чтобы видеть спрос до того, как переключать на всех.
- Делит общий `ImportQuota`/`LINK_IMPORT_LIMIT` с остальными импортами бота, покрыт той же аналитикой (`link_import_started/parsed/failed`), что и другие источники.
- Известное ограничение: ловит только рилсы с речью — вшитый в кадр текст (адрес/цена оверлеем) транскрипция не видит. Процент успешных скачиваний против антискрейпинг-мер Instagram не проверен вживую — именно поэтому пилот сначала только на своём аккаунте.

## 2026-07-27

**Миграция прод-сервера: `31.76.0.133` → `2.26.91.146`**
- Причина: старый сервер держал ещё и VPN-стек (Amnezia/Xray) на порту 443, поэтому Mini App
  жил на нестандартном `:8443`. У части реальных пользователей (подтверждено по analytics —
  `bot_start` без последующего `app_opened`) приложение не открывалось: вероятнее всего,
  провайдер/DPI резал нестандартный HTTPS-порт именно к этому IP, уже засвеченному как VPN-эндпоинт.
  Сам владелец этого не видел, так как его телефон уже тоннелирует трафик через тот же сервер.
- Новый сервер чистый, только это приложение. HTTPS теперь на стандартном 443,
  без порта в URL. Данные не переносились — стартовали с пустой БД по решению.
- Перенесено: nginx + Let's Encrypt (certbot --nginx), systemd unit + бэкап/usage-monitor
  таймеры, `.env` (перенесён напрямую сервер→сервер, без стороннего хранения), git deploy key
  (новый read-only ключ, а не копия старого).
- По пути починили известный баг в истории миграций (см. `Known Operational Notes` в
  `docs/PROJECT_STATE.md`): `prisma migrate deploy` с нуля падал на `add_swipe_description`
  (duplicate column) — колонка уже была в более ранней миграции `deck_default_visible`.
  Решается через `prisma migrate resolve --applied`.
- Telegram webhook переключён на `https://vacanator.xyz/api/telegram/webhook`. После смены DNS
  у Telegram какое-то время висел кэш старого IP (TTL записи 24ч) — доставка `/start`
  временно ошибалась SSL-ошибкой на старом IP:443 (там VPN, не наш nginx). Webhook
  принудительно переустановлен с `ip_address=2.26.91.146`; после этого
  `pending_update_count=0`.
- Старый сервер `31.76.0.133` для этого проекта больше не используется — не деплоить туда.
  VPN-стек и отдельный проект `moPlaces` (`moplaces.vacanator.xyz`) там остаются нетронутыми.

**`/start` теперь сразу даёт кнопку Mini App, analytics stream вернули в личку**
- Пользовательский ответ на `/start` теперь содержит inline web_app-кнопку `Открыть приложение`, поэтому новым людям не нужно искать нижнюю menu button в Telegram.
- Telegram helper теперь проверяет HTTP-ответ Bot API и бросает явную ошибку, если Telegram не принял сообщение, вместо молчаливого игнорирования.
- Продовый режим снова фиксируется как `ANALYTICS_TELEGRAM_ENABLED=1`: analytics продолжает писаться в SQLite/JSONL и дополнительно дублируется админу в личку; kill-switch `ANALYTICS_TELEGRAM_ENABLED=0` остаётся.

**Уточнён источник `/start` и убран шум аналитики в личку**
- В admin-уведомлении `/start` больше не пишется мутное `нет start payload`: пустой payload теперь явно объясняется как прямой заход, поиск Telegram, профиль бота, кнопка Start или обычная ссылка без `?start=...`.
- Временный режим без сырых JSON-сообщений в личку отменён; полная аналитика снова дублируется в Telegram при `ANALYTICS_TELEGRAM_ENABLED=1`.

**Уведомление админу о каждом `/start`**
- `/start` теперь отдельно отправляет `ADMIN_TG_ID` human-readable уведомление с username, именем, Telegram id, language_code и deep-link payload (`/start <payload>`).
- Для источников трафика можно использовать ссылки вида `https://t.me/certified7overBot?start=ads_instagram`; payload попадёт в уведомление и в `bot_start` analytics properties.
- Отдельный kill-switch: `BOT_START_NOTIFY_ENABLED=0` отключает только эти start-уведомления, не трогая support/usage/analytics.

**Зафиксирован актуальный project state**
- Добавлен `docs/PROJECT_STATE.md`: текущая память проекта по продакшену, UI, импорту, лимитам, аналитике, `/usage`, support/export, деплою, бэкапам, рискам и follow-up'ам.
- README теперь ссылается на `docs/PROJECT_STATE.md`, а `docs/RESTORE.md` дополнен командами для analytics JSONL / Telegram stream / kill-switch.

**Полное покрытие продуктовой аналитикой + управляемые sink'и**
- `trackEvent()` теперь пишет не только в SQLite `AnalyticsEvent`, но умеет опционально дублировать события в JSONL-файл (`ANALYTICS_FILE_ENABLED=1`, default path `data/analytics-events.jsonl`) и слать каждое событие админу в Telegram (`ANALYTICS_TELEGRAM_ENABLED=1`). `ANALYTICS_ENABLED=0` полностью ставит аналитику на паузу без деплоя.
- Добавлен `/api/analytics` для клиентских событий Mini App и `AnalyticsTracker`: логируются `app_opened`, `screen_view`, tab navigation, фильтры/сортировки, открытие/редактирование/удаление карточек, геолокация, support-start, export-click и внешние ссылки.
- Backend покрыт серверными событиями: list/detail/create/update/delete мест, link import success/fail по причинам, export token/download, quota view, language change, support submit. Telegram webhook покрывает команды, `/usage`, все bot import флоу, draft created, approve/reject/stale callback и ignored messages.
- Суточный usage-report теперь показывает active users и топ событий за 24 часа, а не только `place_created`/`bot_start`.

**Вернули `/usage` для админа**
- Бот снова понимает `/usage` только от `ADMIN_TG_ID`: команда отправляет последний HTML-отчёт из `data/usage-report-latest.html`.
- `scripts/usageReport.mjs` теперь обновляет этот cached report на каждом hourly/daily monitor run, а сам monitor по-прежнему читает journal от root/systemd, поэтому токены/нейроны не обнуляются из-за прав веб-процесса.
- `sendTelegramMessage()` получил опции `parseMode` / `disableWebPagePreview`, чтобы отчёт форматировался так же, как daily systemd monitor.

**Счётчик импортов по ссылке в Profile, лимит выключен**
- В Profile добавлена карточка «Импорты по ссылке» с количеством оставшихся импортов; сейчас backend отдаёт `remaining: null`, UI показывает `∞`.
- `ImportQuota` теперь реально ограничивает только если задан `LINK_IMPORT_LIMIT`; пока переменная пустая/не задана, импорты не списываются и не блокируются.
- Убраны пользовательские тексты про фиксированные «5 импортов», чтобы не обещать лимит, который сейчас выключен.

**Публикационный polish: markdown roundtrip + чистый lint/build**
- `parseDateMarkdown` теперь обратно совместим со старым prefill-форматом: `Тип: DATE` не ломает разбор и превращается в тег `date`, `Описание для свайпа:` не обрывает парсинг локаций, повторные блоки `Место:` с тем же адресом мержатся, а не плодят дубли.
- `Ссылка:` разделена по новой модели данных: Яндекс.Карты остаются в `Location.url`, обычные URL (сайт/Instagram/TG/бронь) уходят в `PlaceLink`, с сохранением простой метки из формата `Ссылка: Instagram: https://...`.
- Экспорт zip теперь включает `PlaceLink` и пишет их обратно в markdown отдельными строками `Ссылка: метка: URL`; demo seed тоже сохраняет `links`.
- Почищен lint baseline: убраны `setState` прямо в effect в фильтре/деталке, снят warning в `socialImport`, поправлен cleanup resize-listener у Leaflet-карты.

## 2026-07-26 (6)

**Новый таб «Profile» — сапорт в приложении, инфо о боте, экспорт вернулся**
- Третий таб в `NavBar` (`/profile`, `ProfileScreen`): карточка «About the bot» (что бот делает, лимит 5 бесплатных импортов), форма Support (textarea → `POST /api/support`, тот же лог/пересылка админу, что и у `/support` в боте — вынесено в общий `src/lib/support.ts::submitSupportMessage()`, чтобы не дублировать между ботом и приложением), и кнопка «Export all as files» — та же логика, что раньше жила в шапке Ideas Storage под флагом `SHOW_EXPORT`, теперь просто на новом месте (флаг убран, код не менялся).
- `webhook/route.ts::handleSupportCommand` теперь тоже вызывает `submitSupportMessage()` вместо своей копии.

**Мелкие правки по фидбеку**
- Кнопка «Назад» на экране места — ещё +14px вниз (не трогал общий `--content-top-gap`, чтобы не сдвинуть остальные экраны, добавил локальный сдвиг только на этом хедере).
- Вставка ссылки в приложении (Ideas Storage → Link): раньше при вставке блока «Название / Адрес / Ссылка» (как копирует «Поделиться» в Яндекс.Картах) весь блок так и оставался в поле как есть — сервер сам вытаскивал из него ссылку регэкспом, а в UI сидел «мусор» вокруг. Теперь то же самое поле сразу схлопывается до голой ссылки, как только она находится в тексте (`findYandexMapsLink`, переехал из `socialImport.ts` в `coords.ts` — теперь используется и на клиенте без затягивания в бандл серверных AI/Brave-зависимостей, и на сервере через ре-экспорт).
- Карточка места (Ideas Storage): порядок в строке локации поменян местами — цветной кружок метро теперь слева, адрес — после него (было наоборот).

## 2026-07-26 (5)

**Форма места: убрали ручной ввод координат, поле карты — только Яндекс**
- Поле «55.75, 37.61 or a maps link» в `DateIdeaForm` показывало сырые координаты и принимало вперемешку и координаты, и ссылку — плохой UX, координаты не должны быть тем, что вводит человек. Убрали поле полностью; `lat/lng` остаются во внутреннем состоянии/типах/базе (нужны для маркеров), но никогда не отображаются.
- Остались два способа задать точку: (1) поле «Yandex Maps link» (`placeholder="https://yandex.ru/maps/..."`, только Яндекс — новая `isYandexMapsUrl()` в `coords.ts`), парсит координаты через уже существующий `parseMapsLink`; (2) кнопка «Choose on map» → тот же `LocationPicker`, координаты только во внутреннем состоянии. Обе схлопываются в один и тот же индикатор «✓ Location selected» с кнопкой «Clear».
- Обратная совместимость: у старых записей `location.url` мог быть чем угодно (Instagram и т.п.) — при открытии редактирования такой урл не попадает в поле карты (`toLocationForm` проверяет `isYandexMapsUrl`), а при сохранении переносится в общий список `links` (с дедупом), не теряется и не ломает форму. Существующие `lat/lng` сохраняются при сабмите, даже если пользователь ни разу не трогал карту/ссылку.

**Баг импорта: Instagram-ссылка (без ссылки на карту) больше не попадает в `location.url`**
- Реальная причина была не в `cloudflareAi.ts`/`parsePostTextMulti` (там уже стояла защита с прошлой сессии) — а в фолбэке самого вебхука: когда модель не находила `mapUrl`, `sendDraftsForApproval` использовала `hiddenLinks[0]` (первая спрятанная ссылка в посте, какая попадётся) как есть, без проверки домена. Если единственной ссылкой в посте была Instagram — она и уходила в `location.url`, а форма показывала её как «Maps link».
- Новый `resolveLocationUrl()` в `webhook/route.ts`: `location.url` теперь получает либо `idea.mapUrl`, либо фолбэк — но только если фолбэк проходит `isMapsProviderLink()` (Яндекс/2ГИС/Google/goo.gl). Если нет — фолбэк не теряется, а уходит в `idea.links` (с дедупом), тем же путём, что и `otherLinks` от модели.
- Заодно поправлен legacy-парсер `parseDateMarkdown.ts`: ключ `Ссылка:` раньше безусловно писался в `location.url`; теперь проверяется через `isYandexMapsUrl()` — не-картографическая ссылка уходит в `links`, а не притворяется картой.
- Фильтр станций метро на карте (показывает только станции с `lat/lng`) — проверили, это ожидаемое поведение (нет координат → нет маркера → нечего фильтровать), не баг. Не трогали.

## 2026-07-26 (4)

**Раздел «Links» — новая модель `PlaceLink`, паритет с мобильным приложением**
- До сих пор у места был только один слот под ссылку на локацию (`Location.url`) — он одновременно должен был быть и «ссылкой на карту» (для маркера), и «любой другой полезной ссылкой» (плейсхолдер прямо предлагал «Link (booking, instagram, etc.)»). Это и было причиной бага «ссылку на инсту записал в карты» — при парсинге деть было ссылке больше некуда.
- Новая модель `PlaceLink` (`label String?`, `url String`, `position Int`, каскад от `DateIdea`) — независимый список произвольных ссылок на место (Instagram, сайт, бронирование, исходный пост), отдельно от `Location.url`, который теперь однозначно «ссылка на карту для этой точки». Мигрирован через ручной SQL (`20260726150000_add_place_links`), как и остальные миграции в проекте.
- `POST/PATCH /api/date-ideas(/[id])` принимают и отдают `links`; `DateIdeaForm` получил секцию «Links» (label + url, добавить/удалить — как локации), `PlaceDetailScreen` показывает ссылки в отдельном блоке (label или хостнейм, как в `PlaceLinkRow` на iOS).
- Парсинг постов (`cloudflareAi.ts` → `MULTI_SYSTEM_PROMPT`) теперь просит модель отдельно вернуть `otherLinks: string[]` — любые ссылки на место, которые НЕ ведут на карту (Instagram/сайт/бронирование/пост). `socialImport.ts::parsePostTextMulti` собирает их в `links`, а заодно ловит случай, когда модель всё-таки перепутала и вернула не-картографическую ссылку как `mapUrl` (`isMapsProviderLink` её отклонил) — вместо того чтобы её терять, она тоже уходит в `links`. Ссылки видно и в превью телеграм-сообщения на approve (`formatIdeaPreview`), и в `ImportReviewSheet` при импорте по ссылке в приложении.

**Цвет линии метро на карточке места (Ideas Storage)**
- На карточке метро было просто частью одной блёклой строки «адрес · M метро» — на пастельном (уже тонированном по линии) фоне карточки почти не читалось. Вынесли станцию в отдельный элемент: цветной кружок линии (`metroLineTone`, та же логика, что в фильтре) + жирный текст цветом `--app-ink`, вместо приглушённого текста вперемешку с адресом.

## 2026-07-26 (3)

**Импорт по ссылке: баги + UX**
- Поле «Paste a Yandex Maps link» в приложении было однострочным `<input>` — шаринг места из Яндекс.Карт копирует блок «Название\nАдрес\nСсылка», а не голую ссылку, и однострочный инпут это калечит/обрезает при вставке. Заменили на `<textarea>`; сервер и так уже вытаскивал ссылку регэкспом из произвольного текста, так что достаточно было перестать терять текст на входе.
- Полноэкранный лоадер со спиннером на время парсинга ссылки («Reading the link… AI is looking up the place») — раньше единственным индикатором был текст на кнопке, легко было не заметить, что вообще что-то происходит.
- Новый `ImportReviewSheet` — панель снизу после успешного парсинга: заголовок «Found N place(s)» по центру, карточка на каждое найденное место, кнопки Добавить / Редактировать / Удалить. Раньше распарсенное место просто вываливалось инлайн-формой в общий поток страницы — легко было принять за случайный мусор снизу. Паттерн подсмотрен в iOS-приложении.
- Плейсхолдеры во всех текстовых полях побледнели (`placeholder:text-[var(--app-muted)]/55`) — раньше были почти как обычный текст.
- В `MultiSelectFilter` (и Tags, и Metro) добавлен поиск — не нужно листать весь список руками.

**Баг парсинга: боту иногда подсовывали не-картографическую ссылку как `mapUrl`**
- При пересылке поста модель иногда возвращала `mapUrl`, ведущий на Instagram/сайт/бронирование вместо настоящей карты — из-за этого не парсились координаты (`parseMapsLink` на не-картографической ссылке закономерно не находит ничего) и в базу улетала неправильная ссылка на месте. Добавили `isMapsProviderLink()` в `socialImport.ts` — валидирует хост/путь (Яндекс.Карты, 2ГИС, Google Maps, goo.gl) перед тем как доверять `mapUrl` от модели; если не похоже на карту — трактуем как `null`, а не подсовываем как есть. Заодно ужесточили промпт (`cloudflareAi.ts`): явный запрет подставлять Instagram/сайт/бронирование/телеграм-пост в `mapUrl`, даже если это единственная ссылка в посте.

## 2026-07-26 (2)

**Минимальная своя аналитика — событие `place_created` с источником**
- Новая модель `AnalyticsEvent` (name, telegramUserId, properties-JSON, createdAt) + `src/lib/analytics.ts::trackEvent()` — не бросает исключений, чтобы сбой записи аналитики никогда не ронял реальное действие пользователя.
- `place_created` трекается на каждом пути создания места, с `source`: `manual`, `file_import`, `link_in_app` (все три — через `POST /api/date-ideas`, source приходит из клиента) и `bot_yandex_link` / `bot_channel_forward` / `bot_telegram_post_link` / `bot_pasted_text` (бот, source лежит на самой `PendingImport` — новое поле `source`, проставляется в момент создания черновика, читается при approve).
- Заодно `bot_start` — считаем каждый `/start`, простая метрика привлечения.
- Суточный отчёт мониторинга (`scripts/usageReport.mjs`, уже шлёт Cloudflare/Brave-квоты в телеграм) теперь дополнительно читает `AnalyticsEvent` напрямую из `data/app.db` (`better-sqlite3`, read-only, как и `backupDb.mjs`) и добавляет секцию «Продукт»: сколько мест создано за 24ч и по каким источникам, сколько стартов бота. Так числа реально видны, а не просто копятся в таблице.
- Сознательно не стали сразу тащить внешний сервис (PostHog/Plausible/etc) — самодостаточная SQLite-таблица без новых зависимостей и внешних аккаунтов, апгрейд обсуждается отдельно если понадобятся полноценные дашборды/воронки.

## 2026-07-26

**Добавление места в приложении — только по ссылке, файл/экспорт спрятаны**
- Кнопки «Import file» и «Export» на Ideas Storage скрыты за константами `SHOW_FILE_IMPORT`/`SHOW_EXPORT` в `StorageScreen.tsx` (`false`) — сам функционал (парсинг .md/.txt, zip-экспорт, `/api/export*`) никуда не делся, просто нет входа в UI. Вернуть — одна строчка.
- Новый режим «Link» в панели добавления: вставляешь ссылку на Яндекс.Карты прямо в приложении, `POST /api/date-ideas/from-link` парсит через `parseYandexMapsLink` (тот же путь, что использует бот) и возвращает черновик — дальше обычный review/save через `DateIdeaForm`, как раньше было только для файлов. Только Яндекс.Карты, посты/пересланные каналы — по-прежнему только через бота.
- Важно: этот новый роут **делит один `ImportQuota` с ботом** (ключ — тот же `telegramId`) — иначе можно было бы обойти лимит в 5 бесплатных импортов, гоняя через оба входа.

**Инфраструктура для демо-наполнения новых аккаунтов**
- `src/lib/demoPlaces.ts`: `seedDemoPlacesIfEmpty(telegramUserId)` — если у пользователя ноль мест, создаёт набор из `DEMO_PLACES_MARKDOWN` (обычный формат markdown-импорта). Подключено в `GET /api/date-ideas`, так что срабатывает независимо от того, зашёл ли человек через бота или сразу в Mini App.
- Список сейчас **пустой** — сидинг no-op, пока не добавлены реальные демо-места (ждём файлы).
- Не ресидится повторно, если пользователь удалил все места сам (проверка на `count === 0`, а не отдельный флаг «уже сидили») — сознательный трейд-офф простоты: реюз для "сбросить к демо" не хуже, чем лишняя таблица-флаг.

## 2026-07-25

**Публичный релиз — multi-tenant pivot, свайпы/мэтчи убраны**
- Готовим бота к реальным пользователям. Раньше вся база была общая на двоих (жёстко зашитые `OWNER_TG_ID`/`PARTNER_TG_ID`); теперь любой Telegram-пользователь, открывший бота, получает свой изолированный аккаунт — `DateIdea.telegramUserId`, все API/вебхук-хендлеры скоупятся по нему. `telegramAuth.ts` больше не проверяет allowlist, просто доверяет валидной HMAC-подписи initData.
- **Свайпы/мэтчи убраны полностью** — не фича-флаг, а реальное удаление: `/api/deck`, `/api/swipe`, `/api/matches*`, `SwipeScreen`/`MatchesScreen`, вкладки в таббаре, модели `Swipe`/`Match`/`Direction` в схеме (миграция `20260725120000_multi_tenant_drop_swipes`). Парная механика была специфична для "владелец+партнёрша"; для одиночных аккаунтов её нет смысла тащить — если понадобится позже, форма будет другая (нужна концепция пары/приглашения, которой пока нет).
- **`/api/export`** теперь тоже скоупится по пользователю — раньше отдавал всю базу целиком, что при открытой регистрации было бы утечкой чужих данных. Токен для скачивания (`exportToken.ts`) теперь несёт `telegramId`, не только exp+подпись.
- **Бэкфилл** — `scripts/backfillOwnerTelegramId.mjs <telegramId>`, разово после деплоя миграции: у всех существующих `DateIdea` (созданных до пивота) `telegramUserId` был пустой строкой по дефолту миграции, бэкфилл присваивает их реальному владельцу, чтобы ничего не потерялось.
- **Импорт: 5 бесплатных запросов на пользователя** — `src/lib/importQuota.ts` (`ImportQuota` в схеме), считает попытку (не только успешный save — неудачный парсинг тоже жжёт Cloudflare/Brave квоту), проверяется перед каждым AI-вызовом во всех хендлерах вебхука. После лимита — вежливый отказ, добавить вручную по-прежнему можно.
- **`/support`** — команда бота, сообщение уходит и в новую таблицу `SupportMessage` (на случай если телеграм-уведомление потеряется), и админу в личку (`ADMIN_TG_ID`). `/start` — приветствие с краткой инструкцией, т.к. бот теперь публичный и рассчитан на людей без контекста.
- **Автобэкап БД** и **мониторинг расхода Cloudflare/Brave квоты** — перенесены (с адаптацией под нашу инфраструктуру: другой сервис/порт/юзер/БД) из MoPlaces. `scripts/backupDb.mjs` + `deploy/certified-loverboy-backup.*` — консистентный снимок раз в сутки на сервере (не на ноуте — учитывая, что деплоим теперь с телефона). `scripts/usageReport.mjs` + `deploy/certified-loverboy-usage-monitor-*` — почасовые алерты + суточный отчёт в Telegram. Оба требуют разовой установки systemd-юнитов, см. `docs/RESTORE.md`.
- **Отложено осознанно**: платная подписка (обсуждали Telegram Stars — `sendInvoice` с `currency: "XTR"`, без своего эквайринга/кассы — хороший кандидат, но отдельным заходом), rate-limit на импорт сверх 5-разового лимита, инвайт-коды для регистрации (регистрация открытая, бот должен быть находим в поиске Telegram).

**Парсинг импорта — портировано из MoPlaces (`certified-fool`)**
- У нас и в MoPlaces (независимый iOS-проект на форке этого бэкенда) разошёлся парсинг ссылок/постов — там ушли дальше. Перенесли назад в бота 4 улучшения (без изменений в MoPlaces, оба проекта независимы: разные VPS-сервисы/порты/БД/systemd-юзеры, только общий VPS):
  1. **Мульти-место на пост** — `extractIdeasFromText`/`parsePostTextMulti` в `cloudflareAi.ts`/`socialImport.ts`. Один пост канала может перечислять несколько мест — теперь на каждое своя карточка approve/reject (`sendDraftsForApproval` в вебхуке), а не только первое найденное.
  2. **Точные координаты Яндекс.Карт** — вместо парсинга URL достаём `data-coordinates`/`mapLocation.center` прямо из HTML страницы организации (`yandexPageCoordinates`), это реальный пин, а не то, что попало в адресную строку.
  3. **Импорт по ссылке на сам telegram-пост** (`t.me/...`), без форварда — `fetchTelegramPostText` ходит на публичную embed-страницу (`?embed=1`) и достаёт тело поста вместе со скрытыми ссылками из `<a href>`. Триггерится только когда всё сообщение — голая ссылка (чтобы не путать со случайным упоминанием t.me-ссылки внутри целиком вставленного текста поста).
  4. `findYandexMapsLink`/`findTelegramPostLink` обрезают хвостовую пунктуацию сразу после URL.
- `ExtractedIdea` получил поле `mapUrl` — ссылка карты, которую модель привязала конкретно к этому месту (используется как приоритет над общей ссылкой на пост/сообщение).
- Свайп/мэтч-механика и скрытие цены от партнёрши — специфика этого проекта, в MoPlaces сознательно не переносились (там одиночный сценарий, не парный).

## 2026-07-22

**Импорт из Telegram-постов**
- Владелец может переслать пост из телеграм-канала боту напрямую — текст/подпись поста парсится LLM (`parsePostText` в `src/lib/socialImport.ts`), без похода по ссылке (в отличие от Yandex Maps-флоу, который фетчит страницу). Координаты вытаскиваются из любой карта-ссылки/пары чисел прямо в тексте поста через существующий `parseMapsLink`.
- Триггерится только на форвард именно из канала (`forward_origin.chat.type === "channel"` / legacy `forward_from_chat.type`) — форварды из групп/от людей не трогаем.
- Фото в постах игнорируется намеренно — берём только `text`/`caption`. Один пост = одно место (без мульти-локации, как в markdown-импорте).
- Fallback: если форвард не работает (защищённый контент канала и т.п.), можно вставить текст поста обычным сообщением (от 40 символов, чтобы не ловить случайные короткие сообщения) — тот же парсинг. Каждое такое использование логируется (`[import] owner pasted post text instead of forwarding ...`), чтобы отследить, как часто форвард не срабатывает.
- Дальше — тот же approve/reject флоу через `PendingImport` и инлайн-кнопки, что и у Yandex-ссылок.

## 2026-07-21

**Инфраструктура**
- Задеплоено на VPS Latvia (`31.76.0.133`) как `certified-loverboy.service`, порт 3101, за nginx на `https://vacanator.xyz:8443/`. Порт 443 занят VPN-стеком сервера (Amnezia Xray) — туда не лезем, HTTPS у нас на 8443.
- `scripts/deploy.sh` — деплой одной командой, сам решает какие шаги нужны (см. README).
- Домен `vacanator.xyz` — ранее в памяти числился как занятый другим проектом, по факту сервер был чист (nginx даже не стоял), конфликта нет.

**Данные / модель**
- Свиданка (`DateIdea`) больше не хранит адрес/метро/координаты напрямую — вынесено в отдельную таблицу `Location` (один-ко-многим), у одной идеи может быть несколько мест, у каждого свои address/metro/lat/lng/url.
- Убраны поля `inPartnerDeck`/`showPriceToPartner` — раньше были чекбоксы ручного управления видимостью, оказались лишними: теперь ВСЕ свиданки всегда видны партнёрше, а цена ей — всегда скрыта (без исключений).
- Добавлен `DateIdeaType` (`DATE`/`FOOD`) и `Match.isFavorite` (Codex).
- `swipeDescription` — отдельное короткое поле специально для карточки свайпа (Codex), не путать с обычным `description`.

**Auth**
- Полностью без пароля — Telegram Mini App `initData`, роль по telegram user id. Debug-режим вне Telegram: `?debug_init=<initData>`.

**UI**
- Дизайн-система на CSS-переменных (`--app-*`), светлая/тёмная тема, иконки lucide-react вместо эмодзи.
- Карта: пробовали OpenFreeMap/MapLibre (векторные стили), Codex откатил обратно на обычный OpenStreetMap TileLayer — см. `src/components/mapInternals.tsx` для актуального состояния.
- Мульти-select фильтры (теги/метро) — управляемые родителем, чтобы не открывались одновременно.
- Нижний таббар — `position: fixed`, раньше терял это при редизайне и уезжал за экран на длинных страницах.
- Импорт из markdown теперь поддерживает несколько мест на файл (маркеры `Место:`/`Локация:`/`Точка:`, см. `src/lib/parseDateMarkdown.ts`).

**Известные грабли**
- `prisma migrate dev` — shadow-db валидация может падать на этой истории миграций (одна из ранних миграций была сгенерирована раньше по времени, чем должна была логически идти). Рабочий обход: писать миграцию руками и накатывать через `prisma migrate deploy` (не `dev`), которая не делает full-replay с нуля.
- Если `npm run build` падает с "Another next build process is already running" — это скорее всего осиротевший `.next/turbopack` lock-файл от прерванного билда, не реальный конфликт процессов. `rm .next/turbopack` и пересобрать.
- SQLite поддерживает `ALTER TABLE ... DROP COLUMN` напрямую (современная версия в better-sqlite3) — не обязательно городить полный RedefineTables (create new table + copy + rename), которым иногда грешит автогенератор Prisma.

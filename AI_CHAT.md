# AI_CHAT.md

Переписка с AI-ассистентом (deepseek) в процессе разработки тестового задания «Интерфейс бронирования переговорной комнаты».

Формат: краткие запросы и ключевые ответы/решения. Полные листинги кода опущены — они в репозитории.

---

## 1. План реализации

**Пользователь:**
Разработай план для реализации тестового задания.

**AI:**
Предложен план из 10 этапов: каркас → домен → mock API → API-клиент → хуки → UI списка → форма → конфликты → адаптив/a11y → README/деплой.
Ключевые решения:
- Next.js App Router + TypeScript strict, Tailwind, TanStack Query, react-hook-form + zod.
- Бизнес-валидация в `lib/domain/validation.ts`, переиспользуется на клиенте и сервере.
- Mock API через Route Handlers + in-memory store.
- Обработка 409: сообщение, рефетч списка, сохранение данных формы.
- Оценка времени ~5 часов, приоритет — логика и конфликты.

---

## 2. Конфигурация проекта

**Пользователь:**
Покажи package.json (с настройками тестов, линтеров, притера и т.д.), конфиги.

**AI:**
Сформированы:
- `package.json` с зафиксированными версиями (Next 14.2.15, React 18.3.1, TanStack Query 5, react-hook-form, zod, react-day-picker, date-fns, Vitest, Testing Library, MSW).
- `tsconfig.json` (strict, `noUncheckedIndexedAccess`, алиас `@/*`).
- `.eslintrc.cjs` (next/core-web-vitals, @typescript-eslint, react-hooks, jsx-a11y, prettier последним).
- `.prettierrc` (+ `prettier-plugin-tailwindcss`), `.prettierignore`.
- `tailwind.config.ts`, `postcss.config.mjs`.
- `vitest.config.ts`, `vitest.setup.ts`, MSW-сервер и хендлеры.
- `.gitignore`, `.editorconfig`, `.nvmrc` (20), `globals.css`, `layout.tsx`, `QueryProvider`.

---

## 3. Версия Node.js

**Пользователь:**
Какая версия ноды для этих пакетов?

**AI:**
Рекомендовано Node.js 20.x (LTS), минимум 18.17.
Обоснование: Next.js 14 требует ≥18.17, Vitest 2.1.1 поддерживает 18/20+, MSW 2.x в базе требует 18+, но транзитивные зависимости могут требовать новее; Node 20 — безопасный выбор. `.nvmrc` = `20`.

---

## 4. Ошибка запуска: default export

**Пользователь:**
`Unhandled Runtime Error. Error: The default export is not a React Component in page: "/"`

**AI:**
Причина — в `src/app/page.tsx` отсутствует `export default` для React-компонента (или использован именованный экспорт).
Исправление: `export default function HomePage() { ... }` либо `export default HomePage;` в конце файла. Проверить, что компонент возвращает JSX и имя с заглавной буквы.

---

## 5. Доменный слой и mock API

**Пользователь:**
Проект запустился. Что делаем дальше?

**AI:**
Шаг 1 — домен:
- `lib/domain/time.ts`: `toMinutes`, `fromMinutes`, `durationMinutes`, `isWithinWorkday`, `intervalsOverlap` (касание границ — не конфликт), `isPastDateTime`, `buildTimeSlots`.
- `lib/domain/validation.ts`: `validateBooking(input, { existing, now, excludeId? })` с проверками правил 1–7.
- Юнит-тесты `validation.test.ts` (валидный слот, касание границ, start>=end, рабочее время, длительность, конфликт, excludeId, прошедшее время).

Шаг 2 — mock API:
- `lib/server/store.ts`: in-memory `Map` в `globalThis`, сид на сегодня/завтра.
- `lib/server/handlers.ts`: `handleList/Create/Update/Delete`, коды 200/201/204/400/404/409/422.
- Route Handlers: `app/api/bookings/route.ts` (GET, POST), `app/api/bookings/[id]/route.ts` (PATCH, DELETE).
- Проверка через curl и `npm run test`.

---

## 6. API-клиент, хуки и UI

**Пользователь:**
Проверила. Давай дальше.

**AI:**
Шаг 3 — API-клиент:
- `lib/api/errors.ts`: `ApiError`, `ConflictError`, `ValidationError`, `NotFoundError`, `NetworkError`.
- `lib/api/bookings.ts`: `list/create/update/remove` через единую `request`-обёртку; ошибки парсятся в типизированные классы.

Шаг 4 — хуки:
- `useBookings(date)` + `useBookingMutations(date)`.
- Ключевой момент: `onError: invalidate` у мутаций — после 409 список обновится, а форма сохранит введённые данные.

Шаг 5 — UI:
- `Button`, `BookingCalendar`, `BookingList`, `BookingForm`, `BookingDialog`, `page.tsx`.
- Все состояния: загрузка (скелетоны), пусто, ошибка + «Повторить», submitting, конфликт (баннер + тост + рефетч).
- Доступность: `role="dialog"`, `aria-modal`, Escape, клик по фону, `aria-live`.

---

## 7. Предупреждение гидратации

**Пользователь:**
`Warning: Extra attributes from the server: data-new-gr-c-s-check-loaded,data-gr-ext-installed,cz-shortcut-listen`

**AI:**
Это не баг кода — расширения браузера (Grammarly, ColorZilla и т.п.) добавляют атрибуты в `<body>` до гидратации.
Решение: добавить `suppressHydrationWarning` на `<body>` в `layout.tsx`. Проверить в инкогнито. Не использовать атрибут на других элементах без необходимости.

---

## 8. Валидация по полям

**Пользователь:**
(Скриншот: форма с 16:30–14:30, общий баннер «Проверьте данные».) Вывести валидацию для каждого поля.

**AI:**
Пробросить `ApiError.errors` (`ValidationErrorItem[]`) в форму:
- `page.tsx` хранит `serverFieldErrors` и передаёт в `BookingDialog` → `BookingForm`.
- В `BookingForm` через `useEffect` вызывать `setError(err.field, { type: 'server', message })` для каждого поля, кроме `field === 'form'`.
- Общий баннер оставить только для `CONFLICT` и form-level ошибок.
- При изменении поля сбрасывать его ошибку (`clearErrors`).
- Дополнительно — zod `superRefine` для клиентской проверки `start < end` и длительности 30–120 минут.

---

## 9. Ширина блока ошибки

**Пользователь:**
(Скриншот: ошибка «Максимальная длительность — 2 часа» сжата по тексту.) Сделать блок на всю ширину.

**AI:**
Добавить к `<p>` ошибки классы `block w-full min-w-0 break-words` (плюс `mt-1 text-sm text-red-600`). Родительский `<div>` в grid уже занимает ширину колонки, поэтому сообщение растянется под полем.

---

## 10. Модальное подтверждение удаления

**Пользователь:**
(Скриншот: нативный `confirm()`.) Сделать удаление модальным окном.

**AI:**
Создан `ConfirmDialog` (`role="alertdialog"`, `aria-modal`, фокус на «Отмена», Escape, клик по фону, спиннер на подтверждении).
`Button` обёрнут в `forwardRef` для фокуса.
В `page.tsx` состояние `pendingDelete`; `confirmDelete` вызывает `remove.mutateAsync`, закрывает модалку в `finally`, тост при успехе/ошибке.

---

## 11. Мигающий прелоадер после удаления

**Пользователь:**
При загрузке страницы после удаления долго мигает прелоадер возле курсора. Почему?

**AI:**
Вероятные причины и меры:
- Кнопка без `type="button"` могла вызвать submit/навигацию → задать `type = 'button'` по умолчанию в `Button`.
- Рефетч после `invalidateQueries` — использовать `placeholderData: keepPreviousData`, скелетоны привязать только к `isLoading`.
- `pendingDelete` не сбрасывался при ошибке — добавить `finally { setPendingDelete(null); }`.
- Проверить `aria-busy` и `cursor` у элемента под курсором в DevTools.

---

## 12. Центрирование модалки и минимальный радиус

**Пользователь:**
(Скриншот: модалка прижата к низу на 320px.) Сделать модальное окно посередине с минимальным бордер-радиусом.

**AI:**
В `BookingDialog` и `ConfirmDialog`:
- контейнер: `fixed inset-0 flex items-center justify-center bg-black/40 p-4` (убрать `items-end` и `sm:items-center`);
- панель: `w-full max-w-md rounded bg-white p-5 shadow-xl` (вместо `rounded-t-2xl sm:rounded-2xl`).

---

## 13. Минимальный радиус кнопок и полей

**Пользователь:**
Кнопки и поля формы тоже сделать с минимальным радиусом.

**AI:**
Заменён `rounded-lg` → `rounded` (4px) в `Button`, `BookingForm`, `BookingCalendar`, `BookingList`, блоках ошибок/пустого состояния. Спиннер остался `rounded-full`.

---

## 14. Библиотечный календарь с локализацией

**Пользователь:**
(Скриншот: нативный date-picker.) Добавить библиотечный календарь вместо стандартного с поддержкой языков (по умолчанию русский).

**AI:**
Установлены `react-day-picker` и `date-fns`.
Создан `DatePicker`:
- обёртка над `DayPicker` (`mode="single"`, `locale={ru}`, `weekStartsOn={1}`, `showOutsideDays`);
- значение и `onChange` в формате `YYYY-MM-DD`;
- закрытие по клику вне и Escape;
- переключение языка через `localeCode` (`ru`/`en`).

---

## 15. Иконка вместо эмодзи

**Пользователь:**
Заменить картинку 📅 на иконку.

**AI:**
Эмодзи заменён на инлайн-SVG календаря (16×16, `stroke="currentColor"`), без дополнительных зависимостей. Альтернатива — `lucide-react` (`<Calendar size={16} />`).

---

## 16. Прошедшие даты — только просмотр

**Пользователь:**
Не блокировать выбор прошедших дней. Для прошедших дней отображать список без возможности изменить.

**AI:**
- В `DatePicker` убран `disabled={{ before: today }}`.
- В `page.tsx` вычисляется `isPastDate = date < today`.
- Для прошедшей даты: кнопка «+ Новое бронирование» disabled, `BookingList` получает `readOnly`, скрываются «Изменить»/«Удалить», показывается подсказка «доступен только просмотр».
- Сервер по-прежнему возвращает `IN_PAST` при попытке создать бронь на прошлое.

---

## 17. Мобильные стили и тёмно-синий акцент

**Пользователь:**
(Скриншот: календарь обрезан справа на 320px.) Поменять стили для мобильного режима, а также сделать главный цвет кнопок, фокусов, рамок (активных) тёмно-синим.

**AI:**
- В `tailwind.config.ts` палитра `brand` переведена на тёмно-синий (`brand-600: #172f73`).
- В `globals.css` — переопределения `.rdp-root` (`--rdp-accent-color`, `.rdp-selected .rdp-day_button`, `.rdp-chevron`, hover) и мобильные размеры.
- В `DatePicker` поповер на мобильных: `fixed inset-x-2 top-20 z-[70]`, на десктопе — `sm:absolute sm:left-0 sm:top-full`; подложка `z-[65]`.
- В `BookingCalendar` — `flex-col sm:flex-row`, кнопка «Сегодня» на всю ширину на мобильных.
- В `page.tsx` шапка `flex-col sm:flex-row`, кнопка на всю ширину на мобильных; в `BookingList` кнопки `flex-1 sm:flex-none`.

---

## 18. Цвет календаря и заголовок месяца

**Пользователь:**
(Скриншот: выбранный день синий, «декабрь» с маленькой буквы.) Цвет не поменялся, и название месяца с большой буквы.

**AI:**
- Для `react-day-picker` v9 добавлены селекторы `.rdp-root .rdp-selected .rdp-day_button` с `!important` для фона `#172f73` и белого текста; `.rdp-chevron` — тёмно-синий.
- После правки `tailwind.config.ts` нужен перезапуск dev-сервера.
- Заголовок месяца: проп `formatters.formatCaption` через `date-fns` `format(month, 'LLLL yyyy')` + капитализация первой буквы; `formatWeekdayName` через `EEEEEE`.

---

## 19. Календарь в форме

**Пользователь:**
В форму тоже добавить новый календарь в выбор даты.

**AI:**
В `BookingForm` поле даты переведено на `Controller` из `react-hook-form` + `DatePicker`:
- `control` из `useForm`;
- `<Controller name="date" render={({ field }) => <DatePicker value={field.value} onChange={(d) => { field.onChange(d); clearErrors('date'); }} />} />`.
- В `DatePicker` z-index поповера поднят до `z-[70]`, подложка `z-[65]`, чтобы календарь был поверх модалки (`z-50`).

---

## 20. README

**Пользователь:**
Написать ридми файл. Сделай общий ридми файл.

**AI:**
Сформирован единый `README.md`: стек, запуск, архитектура и разделение слоёв, таблица бизнес-правил 1–8, обработка 409, состояния UI, доступность/адаптив, дизайн, тесты, демо-сценарий конфликта, ограничения и улучшения, затраченное время, ссылки.

---

## Итог

В ходе работы с AI:
- спроектирована архитектура с разделением домена, API-клиента, mock API и UI;
- реализованы все 8 бизнес-правил с дублированием на клиенте и сервере;
- обработан серверный конфликт 409 с сохранением данных формы и рефетчем списка;
- добавлены состояния загрузки/пусто/ошибка/submitting/конфликт;
- реализованы модальные окна с доступностью и адаптивом;
- подключён библиотечный календарь с русской локалью и переключением языка;
- настроены ESLint, Prettier, Vitest, MSW, strict TypeScript;
- подготовлены README и данный файл переписки.
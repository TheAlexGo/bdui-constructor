# Overrides Editor - Интерактивный редактор серверных директив

## Обзор

Механизм Overrides был полностью переработан для поддержки интерактивного редактирования серверных директив, включая настройку `items` через `@foreach`.

## Основные возможности

### 1. Интерактивное редактирование без raw JSON

Вместо редактирования сырого JSON, редактор предоставляет интерактивные пресеты для каждой директивы:

- **Reference (@ref)** - ссылки на переменные
- **Interpolation ($$@var$$)** - интерполяция строк
- **Map ({var, map, default})** - маппинг значений
- **If (@if)** - условная логика
- **Foreach (@foreach)** - итерация массивов и создание items
- **If Ctx (@if_ctx)** - условия с контекстом

### 2. Автодополнение ключей

Компонент `KeyAutocomplete` предоставляет подсказки для:
- **ctx** - поля из текущего объекта итерации (для foreach)
- **serverData** - данные от сервера
- **serverVars** - серверные переменные

### 3. Поддержка items через @foreach

Основная фича: теперь можно настраивать `items` в overrides через интерактивный редактор `@foreach`:

```typescript
{
  "container_id": {
    "@foreach": [
      "photos",        // sourceKey - массив из serverData
      "items",         // targetField - целевое поле
      {                // itemTemplate - шаблон элемента
        "type": "photo",
        "url": "@photo_url",
        "caption": "$$@caption$$"
      }
    ]
  }
}
```

## Архитектура

### Файловая структура

```
src/widgets/builder/ui/OverridesEditor/
├── serverTypes.ts              # Типы для пресетов и директив
├── KeyAutocomplete.tsx         # Автодополнение ключей
├── NewOverridesEditor.tsx      # Главный компонент редактора
├── OverridePropertyEditor.tsx  # Редактор свойств node
├── validation.ts               # Валидация директив
├── presets/
│   ├── index.tsx              # Экспорт всех пресетов
│   └── ForeachPreset.tsx      # Пресет для @foreach с items
└── OverridesEditor.module.css # Стили
```

### Компоненты

#### NewOverridesEditor
Главный компонент, управляющий списком node overrides.

**Props:**
```typescript
interface NewOverridesEditorProps {
  overrides: Record<string, JsonValue>
  onChange: (overrides: Record<string, JsonValue>) => void
  availableNodeIds: string[]
  autocompleteContext: AutocompleteContext
}
```

#### OverridePropertyEditor
Редактор свойств отдельного node с автоопределением типа директивы.

**Возможности:**
- Автоматическое определение типа значения (reference, map, foreach и т.д.)
- Переключение между preset-редактором и raw JSON
- Добавление новых свойств и серверной логики

#### ForeachPreset
Интерактивный редактор для `@foreach` директивы.

**Возможности:**
- Выбор source array из serverData
- Настройка target field (по умолчанию "items")
- Выбор базового шаблона элемента:
  - Link Item
  - Icon Item
  - Media Item
  - Container Item
  - Custom Item
- Редактирование полей item template с режимами:
  - Literal - статическое значение
  - Reference (@ref) - ссылка на ctx
  - Interpolation ($$@var$$) - интерполяция
  - Map - маппинг значений

#### KeyAutocomplete
Компонент автодополнения с группировкой по категориям.

**Возможности:**
- Поиск по ключам
- Группировка: ctx, serverData, serverVars
- Badge с категорией для каждого ключа

### Типы

#### PresetConfig
Unified тип конфигурации для всех пресетов:

```typescript
type PresetConfig
  = | ReferencePresetConfig
    | InterpolationPresetConfig
    | MapPresetConfig
    | IfPresetConfig
    | ForeachPresetConfig
    | IfCtxPresetConfig
```

#### ForeachPresetConfig
Конфигурация для @foreach с поддержкой items:

```typescript
interface ForeachPresetConfig {
  type: 'foreach'
  sourceKey: string // Ключ массива из serverData
  targetField: string // Целевое поле (по умолчанию "items")
  itemTemplate: ForeachItemTemplate
}

interface ForeachItemTemplate {
  baseType: ForeachItemTemplateType
  fields: Record<string, ForeachItemFieldConfig>
}

interface ForeachItemFieldConfig {
  mode: ValueMode // 'literal' | 'ref' | 'interpolated' | 'map'
  value: JsonValue
}
```

## Валидация

Модуль `validation.ts` предоставляет функции валидации для каждой директивы:

```typescript
// Автоматическая валидация по типу
const validation = validateDirectiveValue(value)

// Специфичная валидация
validateForeachDirective(value)
validateIfDirective(value, '@if')
validateMapDirective(value)
validateIfCtxDirective(value)
```

**Результат валидации:**
```typescript
interface DirectiveValidation {
  isValid: boolean
  errors: string[]
  warnings: string[]
}
```

## Использование

### Интеграция в EntryEditor

```typescript
import { NewOverridesEditor } from './OverridesEditor'

<NewOverridesEditor
  overrides={extractedOverrides}
  onChange={handleOverridesChange}
  availableNodeIds={templateNodeIds}
  autocompleteContext={{
    ctxKeys: [],
    serverDataKeys: Object.keys(mockServerData),
    serverVarsKeys: Object.keys(mockServerVars),
  }}
/>
```

### Создание @foreach для items

1. Выберите node ID контейнера
2. Нажмите "Добавить серверную логику"
3. Выберите "Foreach (items)"
4. Настройте:
   - Source Array: массив из serverData
   - Target Field: "items" (или другое поле)
   - Item Template Type: выберите базовый шаблон
   - Настройте поля template с режимами значений

### Пример: Галерея фото

```typescript
// Исходный override
{
  "gallery_container": {
    "@foreach": [
      "photos",
      "items",
      {
        "type": "photo_item",
        "url": "@photo_url",
        "caption": "$$@caption$$",
        "width": { "var": "size", "map": { "small": 100, "large": 300 }, "default": 200 }
      }
    ]
  }
}
```

**В UI:**
1. Node ID: `gallery_container`
2. Добавить property с пресетом "Foreach (items)"
3. Source Array: `photos`
4. Target Field: `items`
5. Item Template Type: Media Item
6. Настроить поля:
   - `url`: mode=ref, value=`@photo_url`
   - `caption`: mode=interpolated, value=`$$@caption$$`
   - `width`: mode=map, var=`size`, map=`{small:100, large:300}`, default=`200`

## JSON Preview

Каждый пресет включает read-only JSON preview, показывающий результирующую структуру директивы.

## Переключение между режимами

В любой момент можно переключиться между:
- **Preset Editor** - интерактивный редактор
- **Raw JSON** - редактирование сырого JSON

Кнопка переключения доступна в PropertyValueEditor.

## Стилизация

Все стили находятся в `OverridesEditor.module.css` с модульной структурой:
- `.presetContainer` - контейнер пресета
- `.presetSection` - секция пресета
- `.fieldsList` - список полей
- `.fieldItem` - отдельное поле
- `.jsonPreview` - панель JSON preview
- `.autocompleteButton` - кнопка автодополнения

## Будущие улучшения

- [ ] Live preview разрешенных overrides в реальном времени
- [ ] История изменений с undo/redo
- [ ] Экспорт/импорт overrides
- [ ] Шаблоны для частых паттернов
- [ ] Drag & drop для полей в item template
- [ ] Визуальный редактор вложенных структур
- [ ] Интеграция с mock данными для предпросмотра

## Миграция со старого редактора

Старый `OverridesEditor` остается доступным для обратной совместимости, но рекомендуется использовать `NewOverridesEditor`:

```typescript
// Старый способ
import { OverridesEditor } from './OverridesEditor'

// Новый способ
import { NewOverridesEditor } from './OverridesEditor'
```

## Связанные файлы

- `/src/entities/builder/model/overrides.ts` - логика применения overrides
- `/src/bdui/prerender/resolver.ts` - разрешение серверных директив
- `/src/bdui/prerender/types.ts` - типы директив BDUI

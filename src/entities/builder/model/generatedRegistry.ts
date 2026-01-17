import type { BuilderComponentMeta, BuilderComponentType } from './types'

export const builderComponentsRegistry: BuilderComponentMeta[] = [
  {
    "type": "container",
    "title": "Контейнер",
    "description": "Группирует элементы и задает направление и отступы между ними.",
    "isContainer": true,
    "props": [
      {
        "key": "orientation",
        "label": "Направление",
        "description": "Определяет направление, в котором будут располагаться дочерние элементы.",
        "control": "select",
        "options": [
          {
            "value": "vertical",
            "label": "Вертикально",
            "description": "Элементы располагаются сверху вниз."
          },
          {
            "value": "horizontal",
            "label": "Горизонтально",
            "description": "Элементы располагаются слева направо."
          }
        ],
        "defaultValue": "vertical"
      },
      {
        "key": "spacing",
        "label": "Отступ между элементами",
        "description": "Количество пикселей между дочерними блоками.",
        "control": "number",
        "defaultValue": 16,
        "min": 0,
        "step": 1
      }
    ]
  },
  {
    "type": "button",
    "title": "Кнопка",
    "description": "Интерактивная кнопка для запуска действия.",
    "isContainer": false,
    "props": [
      {
        "key": "label",
        "label": "Текст",
        "description": "Подпись кнопки.",
        "control": "text",
        "defaultValue": "Нажать",
        "placeholder": "Введите текст кнопки"
      },
      {
        "key": "variant",
        "label": "Вариант",
        "description": "Определяет визуальный стиль кнопки.",
        "control": "select",
        "options": [
          {
            "value": "default",
            "label": "Основной",
            "description": "Стандартный стиль кнопки."
          },
          {
            "value": "secondary",
            "label": "Вторичный",
            "description": "Менее заметный стиль."
          },
          {
            "value": "outline",
            "label": "Обводка",
            "description": "Кнопка с контуром."
          },
          {
            "value": "ghost",
            "label": "Призрачный",
            "description": "Минималистичный стиль без фона."
          },
          {
            "value": "destructive",
            "label": "Опасный",
            "description": "Используется для критичных действий."
          },
          {
            "value": "link",
            "label": "Ссылка",
            "description": "Выглядит как ссылка."
          }
        ],
        "defaultValue": "default"
      },
      {
        "key": "size",
        "label": "Размер",
        "description": "Определяет высоту и внутренние отступы кнопки.",
        "control": "select",
        "options": [
          {
            "value": "default",
            "label": "Стандартный",
            "description": "Базовый размер."
          },
          {
            "value": "sm",
            "label": "Маленький",
            "description": "Компактный размер."
          },
          {
            "value": "lg",
            "label": "Большой",
            "description": "Увеличенный размер."
          },
          {
            "value": "icon",
            "label": "Иконка",
            "description": "Кнопка квадратной формы."
          },
          {
            "value": "icon-sm",
            "label": "Иконка S",
            "description": "Маленькая квадратная кнопка."
          },
          {
            "value": "icon-lg",
            "label": "Иконка L",
            "description": "Большая квадратная кнопка."
          }
        ],
        "defaultValue": "default"
      },
      {
        "key": "type",
        "label": "Тип",
        "description": "HTML-тип кнопки для форм.",
        "control": "select",
        "options": [
          {
            "value": "button",
            "label": "Button",
            "description": "Обычная кнопка без отправки формы."
          },
          {
            "value": "submit",
            "label": "Submit",
            "description": "Отправка формы."
          },
          {
            "value": "reset",
            "label": "Reset",
            "description": "Сброс значений формы."
          }
        ],
        "defaultValue": "button"
      },
      {
        "key": "disabled",
        "label": "Отключена",
        "description": "Блокирует взаимодействие с кнопкой.",
        "control": "boolean",
        "defaultValue": false
      }
    ]
  },
  {
    "type": "input",
    "title": "Поле ввода",
    "description": "Однострочное поле ввода для пользователя.",
    "isContainer": false,
    "props": [
      {
        "key": "inputType",
        "label": "Тип поля",
        "description": "Определяет формат вводимых данных.",
        "control": "select",
        "options": [
          {
            "value": "text",
            "label": "Текст",
            "description": "Стандартный текстовый ввод."
          },
          {
            "value": "email",
            "label": "Email",
            "description": "Проверка email-формата."
          },
          {
            "value": "password",
            "label": "Пароль",
            "description": "Скрывает вводимые символы."
          },
          {
            "value": "number",
            "label": "Число",
            "description": "Разрешены только числа."
          }
        ],
        "defaultValue": "text"
      },
      {
        "key": "placeholder",
        "label": "Подсказка",
        "description": "Текст, который отображается, когда поле пустое.",
        "control": "text",
        "defaultValue": "Введите значение",
        "placeholder": "Например: Email"
      },
      {
        "key": "disabled",
        "label": "Отключено",
        "description": "Запрещает ввод пользователю.",
        "control": "boolean",
        "defaultValue": false
      },
      {
        "key": "defaultValue",
        "label": "Значение по умолчанию",
        "description": "Текст, который будет показан в поле при первом рендере.",
        "control": "text",
        "defaultValue": "",
        "placeholder": "Введите значение по умолчанию"
      }
    ]
  },
  {
    "type": "badge",
    "title": "Бейдж",
    "description": "Чипс для какой-то информации",
    "isContainer": false,
    "props": [
      {
        "key": "label",
        "label": "Текст",
        "description": "Подпись бейджа.",
        "control": "text",
        "defaultValue": "Badge",
        "placeholder": "Введите текст бейджа"
      },
      {
        "key": "test",
        "label": "Ебалашка",
        "description": "Хуйня.",
        "control": "boolean",
        "defaultValue": false,
        "placeholder": "Какая-то хуйня"
      },
      {
        "key": "variant",
        "label": "Вариант",
        "description": "Определяет визуальный стиль бейджа.",
        "control": "select",
        "options": [
          {
            "value": "default",
            "label": "default",
            "description": ""
          },
          {
            "value": "destructive",
            "label": "destructive",
            "description": ""
          },
          {
            "value": "outline",
            "label": "outline",
            "description": ""
          },
          {
            "value": "secondary",
            "label": "secondary",
            "description": ""
          }
        ]
      }
    ]
  }
]

export const builderComponentsByType: Record<BuilderComponentType, BuilderComponentMeta> = Object.fromEntries(
  builderComponentsRegistry.map(item => [item.type, item]),
)

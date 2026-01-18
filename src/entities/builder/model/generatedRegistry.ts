import type { BuilderComponentMeta, BuilderComponentType } from './types'

export const builderComponentsRegistry: BuilderComponentMeta[] = [
  {
    type: 'container',
    title: 'Контейнер',
    description: 'Группирует элементы и задает направление и отступы между ними.',
    isContainer: true,
    props: [
      {
        key: 'min_width',
        label: 'Min width',
        description: 'минимальная ширина узла',
        control: 'number',
      },
      {
        key: 'min_height',
        label: 'Min height',
        description: 'минимальная высота узла',
        control: 'number',
      },
      {
        key: 'content_mode',
        label: 'Content mode',
        description: 'выравнивание содержимого (если применимо)',
        control: 'group',
        fields: [
          {
            key: 'horizontal',
            label: 'Horizontal',
            description: 'горизонтальное выравнивание',
            control: 'select',
            options: [
              {
                value: 'left',
                label: 'left',
                description: '',
              },
              {
                value: 'right',
                label: 'right',
                description: '',
              },
              {
                value: 'center',
                label: 'center',
                description: '',
              },
              {
                value: 'stretch',
                label: 'stretch',
                description: '',
              },
            ],
          },
          {
            key: 'vertical',
            label: 'Vertical',
            description: 'вертикальное выравнивание',
            control: 'select',
            options: [
              {
                value: 'center',
                label: 'center',
                description: '',
              },
              {
                value: 'stretch',
                label: 'stretch',
                description: '',
              },
              {
                value: 'top',
                label: 'top',
                description: '',
              },
              {
                value: 'bottom',
                label: 'bottom',
                description: '',
              },
            ],
          },
        ],
      },
      {
        key: 'orientation',
        label: 'Направление',
        description: 'Определяет направление, в котором будут располагаться дочерние элементы.',
        control: 'select',
        options: [
          {
            value: 'vertical',
            label: 'Вертикально',
            description: 'Элементы располагаются сверху вниз.',
          },
          {
            value: 'horizontal',
            label: 'Горизонтально',
            description: 'Элементы располагаются слева направо.',
          },
        ],
        defaultValue: 'vertical',
      },
      {
        key: 'spacing',
        label: 'Отступ между элементами',
        description: 'Количество пикселей между дочерними блоками.',
        control: 'number',
        defaultValue: 16,
        min: 0,
        step: 1,
      },
      {
        key: 'position',
        label: 'Position',
        description: '',
        control: 'select',
        options: [
          {
            value: 'relative',
            label: 'relative',
            description: '',
          },
          {
            value: 'absolute',
            label: 'absolute',
            description: '',
          },
        ],
      },
      {
        key: 'width',
        label: 'Width',
        description: 'ширина узла',
        control: 'size',
        options: [
          {
            value: 'floating',
            label: 'floating',
            description: '',
          },
          {
            value: 'wrap_content',
            label: 'wrap_content',
            description: '',
          },
          {
            value: 'fixed',
            label: 'fixed',
            description: '',
          },
        ],
      },
      {
        key: 'minWidth',
        label: 'Min Width',
        description: 'минимальная ширина узла',
        control: 'number',
      },
      {
        key: 'minHeight',
        label: 'Min Height',
        description: 'минимальная высота узла',
        control: 'number',
      },
      {
        key: 'height',
        label: 'Height',
        description: 'высота узла',
        control: 'size',
        options: [
          {
            value: 'floating',
            label: 'floating',
            description: '',
          },
          {
            value: 'wrap_content',
            label: 'wrap_content',
            description: '',
          },
          {
            value: 'fixed',
            label: 'fixed',
            description: '',
          },
        ],
      },
      {
        key: 'paddings',
        label: 'Paddings',
        description: 'внутренние отступы',
        control: 'group',
        fields: [
          {
            key: 'left',
            label: 'Left',
            description: 'отступ слева в px',
            control: 'number',
          },
          {
            key: 'top',
            label: 'Top',
            description: 'отступ сверху в px',
            control: 'number',
          },
          {
            key: 'right',
            label: 'Right',
            description: 'отступ справа в px',
            control: 'number',
          },
          {
            key: 'bottom',
            label: 'Bottom',
            description: 'отступ снизу в px',
            control: 'number',
          },
        ],
      },
      {
        key: 'margins',
        label: 'Margins',
        description: 'внешние отступы',
        control: 'group',
        fields: [
          {
            key: 'left',
            label: 'Left',
            description: 'отступ слева в px',
            control: 'number',
          },
          {
            key: 'top',
            label: 'Top',
            description: 'отступ сверху в px',
            control: 'number',
          },
          {
            key: 'right',
            label: 'Right',
            description: 'отступ справа в px',
            control: 'number',
          },
          {
            key: 'bottom',
            label: 'Bottom',
            description: 'отступ снизу в px',
            control: 'number',
          },
        ],
      },
      {
        key: 'inset',
        label: 'Inset',
        description: 'позиционирование в координатах',
        control: 'group',
        fields: [
          {
            key: 'left',
            label: 'Left',
            description: 'отступ слева в px',
            control: 'number',
          },
          {
            key: 'top',
            label: 'Top',
            description: 'отступ сверху в px',
            control: 'number',
          },
          {
            key: 'right',
            label: 'Right',
            description: 'отступ справа в px',
            control: 'number',
          },
          {
            key: 'bottom',
            label: 'Bottom',
            description: 'отступ снизу в px',
            control: 'number',
          },
        ],
      },
      {
        key: 'border_radius',
        label: 'Border radius',
        description: 'скругления контейнера',
        control: 'group',
        fields: [
          {
            key: 'top_left',
            label: 'Top left',
            description: '',
            control: 'number',
          },
          {
            key: 'top_right',
            label: 'Top right',
            description: '',
            control: 'text',
          },
          {
            key: 'bottom_right',
            label: 'Bottom right',
            description: '',
            control: 'number',
          },
          {
            key: 'bottom_left',
            label: 'Bottom left',
            description: '',
            control: 'number',
          },
        ],
      },
      {
        key: 'border',
        label: 'Border',
        description: '',
        control: 'group',
        fields: [
          {
            key: 'width',
            label: 'Width',
            description: 'ширина обводки',
            control: 'number',
          },
          {
            key: 'color',
            label: 'Color',
            description: 'цвет обводки',
            control: 'color',
          },
          {
            key: 'style',
            label: 'Style',
            description: 'стиль обводки',
            control: 'select',
            options: [
              {
                value: 'dashed',
                label: 'dashed',
                description: '',
              },
              {
                value: 'dotted',
                label: 'dotted',
                description: '',
              },
              {
                value: 'double',
                label: 'double',
                description: '',
              },
              {
                value: 'groove',
                label: 'groove',
                description: '',
              },
              {
                value: 'hidden',
                label: 'hidden',
                description: '',
              },
              {
                value: 'inset',
                label: 'inset',
                description: '',
              },
              {
                value: 'none',
                label: 'none',
                description: '',
              },
              {
                value: 'outset',
                label: 'outset',
                description: '',
              },
              {
                value: 'ridge',
                label: 'ridge',
                description: '',
              },
              {
                value: 'solid',
                label: 'solid',
                description: '',
              },
            ],
          },
        ],
      },
      {
        key: 'contentMode',
        label: 'Content Mode',
        description: 'выравнивание содержимого (если применимо)',
        control: 'group',
        fields: [
          {
            key: 'horizontal',
            label: 'Horizontal',
            description: 'горизонтальное выравнивание',
            control: 'select',
            options: [
              {
                value: 'left',
                label: 'left',
                description: '',
              },
              {
                value: 'right',
                label: 'right',
                description: '',
              },
              {
                value: 'center',
                label: 'center',
                description: '',
              },
              {
                value: 'stretch',
                label: 'stretch',
                description: '',
              },
            ],
          },
          {
            key: 'vertical',
            label: 'Vertical',
            description: 'вертикальное выравнивание',
            control: 'select',
            options: [
              {
                value: 'center',
                label: 'center',
                description: '',
              },
              {
                value: 'stretch',
                label: 'stretch',
                description: '',
              },
              {
                value: 'top',
                label: 'top',
                description: '',
              },
              {
                value: 'bottom',
                label: 'bottom',
                description: '',
              },
            ],
          },
        ],
      },
      {
        key: 'alignment',
        label: 'Alignment',
        description: 'самопозиционирование детей z-контейнера',
        control: 'group',
        fields: [
          {
            key: 'horizontal',
            label: 'Horizontal',
            description: 'горизонтальное выравнивание',
            control: 'select',
            options: [
              {
                value: 'left',
                label: 'left',
                description: '',
              },
              {
                value: 'right',
                label: 'right',
                description: '',
              },
              {
                value: 'center',
                label: 'center',
                description: '',
              },
              {
                value: 'stretch',
                label: 'stretch',
                description: '',
              },
            ],
          },
          {
            key: 'vertical',
            label: 'Vertical',
            description: 'вертикальное выравнивание',
            control: 'select',
            options: [
              {
                value: 'center',
                label: 'center',
                description: '',
              },
              {
                value: 'stretch',
                label: 'stretch',
                description: '',
              },
              {
                value: 'top',
                label: 'top',
                description: '',
              },
              {
                value: 'bottom',
                label: 'bottom',
                description: '',
              },
            ],
          },
        ],
      },
      {
        key: 'background',
        label: 'Background',
        description: 'фон контейнера',
        control: 'group',
        fields: [
          {
            key: 'color',
            label: 'Color',
            description: '',
            control: 'color',
          },
        ],
      },
      {
        key: 'shadow',
        label: 'Shadow',
        description: 'тени контейнера. Не больше 3-х теней в массиве',
        control: 'shadow',
      },
    ],
  },
  {
    type: 'button',
    title: 'Кнопка',
    description: 'Интерактивная кнопка для запуска действия.',
    isContainer: false,
    props: [
      {
        key: 'label',
        label: 'Текст',
        description: 'Подпись кнопки.',
        control: 'text',
        defaultValue: 'Нажать',
        placeholder: 'Введите текст кнопки',
      },
      {
        key: 'variant',
        label: 'Вариант',
        description: 'Определяет визуальный стиль кнопки.',
        control: 'select',
        options: [
          {
            value: 'default',
            label: 'Основной',
            description: 'Стандартный стиль кнопки.',
          },
          {
            value: 'secondary',
            label: 'Вторичный',
            description: 'Менее заметный стиль.',
          },
          {
            value: 'outline',
            label: 'Обводка',
            description: 'Кнопка с контуром.',
          },
          {
            value: 'ghost',
            label: 'Призрачный',
            description: 'Минималистичный стиль без фона.',
          },
          {
            value: 'destructive',
            label: 'Опасный',
            description: 'Используется для критичных действий.',
          },
          {
            value: 'link',
            label: 'Ссылка',
            description: 'Выглядит как ссылка.',
          },
        ],
        defaultValue: 'default',
      },
      {
        key: 'size',
        label: 'Размер',
        description: 'Определяет высоту и внутренние отступы кнопки.',
        control: 'select',
        options: [
          {
            value: 'default',
            label: 'Стандартный',
            description: 'Базовый размер.',
          },
          {
            value: 'sm',
            label: 'Маленький',
            description: 'Компактный размер.',
          },
          {
            value: 'lg',
            label: 'Большой',
            description: 'Увеличенный размер.',
          },
          {
            value: 'icon',
            label: 'Иконка',
            description: 'Кнопка квадратной формы.',
          },
          {
            value: 'icon-sm',
            label: 'Иконка S',
            description: 'Маленькая квадратная кнопка.',
          },
          {
            value: 'icon-lg',
            label: 'Иконка L',
            description: 'Большая квадратная кнопка.',
          },
        ],
        defaultValue: 'default',
      },
      {
        key: 'type',
        label: 'Тип',
        description: 'HTML-тип кнопки для форм.',
        control: 'select',
        options: [
          {
            value: 'button',
            label: 'Button',
            description: 'Обычная кнопка без отправки формы.',
          },
          {
            value: 'submit',
            label: 'Submit',
            description: 'Отправка формы.',
          },
          {
            value: 'reset',
            label: 'Reset',
            description: 'Сброс значений формы.',
          },
        ],
        defaultValue: 'button',
      },
      {
        key: 'disabled',
        label: 'Отключена',
        description: 'Блокирует взаимодействие с кнопкой.',
        control: 'boolean',
        defaultValue: false,
      },
    ],
  },
  {
    type: 'input',
    title: 'Поле ввода',
    description: 'Однострочное поле ввода для пользователя.',
    isContainer: false,
    props: [
      {
        key: 'inputType',
        label: 'Тип поля',
        description: 'Определяет формат вводимых данных.',
        control: 'select',
        options: [
          {
            value: 'text',
            label: 'Текст',
            description: 'Стандартный текстовый ввод.',
          },
          {
            value: 'email',
            label: 'Email',
            description: 'Проверка email-формата.',
          },
          {
            value: 'password',
            label: 'Пароль',
            description: 'Скрывает вводимые символы.',
          },
          {
            value: 'number',
            label: 'Число',
            description: 'Разрешены только числа.',
          },
        ],
        defaultValue: 'text',
      },
      {
        key: 'placeholder',
        label: 'Подсказка',
        description: 'Текст, который отображается, когда поле пустое.',
        control: 'text',
        defaultValue: 'Введите значение',
        placeholder: 'Например: Email',
      },
      {
        key: 'disabled',
        label: 'Отключено',
        description: 'Запрещает ввод пользователю.',
        control: 'boolean',
        defaultValue: false,
      },
      {
        key: 'defaultValue',
        label: 'Значение по умолчанию',
        description: 'Текст, который будет показан в поле при первом рендере.',
        control: 'text',
        defaultValue: '',
        placeholder: 'Введите значение по умолчанию',
      },
    ],
  },
  {
    type: 'badge',
    title: 'Бейдж',
    description: 'Чипс для какой-то информации',
    isContainer: false,
    props: [
      {
        key: 'label',
        label: 'Текст',
        description: 'Подпись бейджа.',
        control: 'text',
        defaultValue: 'Badge',
        placeholder: 'Введите текст бейджа',
      },
      {
        key: 'variant',
        label: 'Вариант',
        description: 'Определяет визуальный стиль бейджа.',
        control: 'select',
        options: [
          {
            value: 'default',
            label: 'default',
            description: '',
          },
          {
            value: 'destructive',
            label: 'destructive',
            description: '',
          },
          {
            value: 'outline',
            label: 'outline',
            description: '',
          },
          {
            value: 'secondary',
            label: 'secondary',
            description: '',
          },
        ],
      },
    ],
  },
]

export const builderComponentsByType: Record<BuilderComponentType, BuilderComponentMeta> = Object.fromEntries(
  builderComponentsRegistry.map(item => [item.type, item]),
)

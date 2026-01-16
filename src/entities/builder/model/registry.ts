import type { BuilderComponentMeta, BuilderComponentType } from './types'

/**
 * Метаданные всех доступных компонентов конструктора.
 * Используются для палитры, генерации форм и значений по умолчанию.
 */
export const builderComponentsRegistry: BuilderComponentMeta[] = [
  {
    type: 'container',
    title: 'Контейнер',
    description: 'Группирует элементы и задает направление и отступы между ними.',
    isContainer: true,
    props: [
      {
        key: 'orientation',
        label: 'Направление',
        description: 'Определяет, в каком направлении будут располагаться дочерние элементы.',
        control: 'select',
        defaultValue: 'vertical',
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
        description: 'Подпись кнопки, отображается внутри компонента.',
        control: 'text',
        defaultValue: 'Нажать',
        placeholder: 'Введите текст кнопки',
      },
      {
        key: 'variant',
        label: 'Вариант',
        description: 'Определяет визуальный стиль кнопки.',
        control: 'select',
        defaultValue: 'default',
        options: [
          { value: 'default', label: 'Основной', description: 'Стандартный стиль кнопки.' },
          { value: 'secondary', label: 'Вторичный', description: 'Менее заметный стиль.' },
          { value: 'outline', label: 'Обводка', description: 'Кнопка с контуром.' },
          { value: 'ghost', label: 'Призрачный', description: 'Минималистичный стиль без фона.' },
          { value: 'destructive', label: 'Опасный', description: 'Используется для критичных действий.' },
          { value: 'link', label: 'Ссылка', description: 'Выглядит как ссылка.' },
        ],
      },
      {
        key: 'size',
        label: 'Размер',
        description: 'Высота и внутренние отступы кнопки.',
        control: 'select',
        defaultValue: 'default',
        options: [
          { value: 'default', label: 'Стандартный', description: 'Базовый размер.' },
          { value: 'sm', label: 'Маленький', description: 'Компактный размер.' },
          { value: 'lg', label: 'Большой', description: 'Увеличенный размер.' },
          { value: 'icon', label: 'Иконка', description: 'Кнопка квадратной формы.' },
          { value: 'icon-sm', label: 'Иконка S', description: 'Маленькая квадратная кнопка.' },
          { value: 'icon-lg', label: 'Иконка L', description: 'Большая квадратная кнопка.' },
        ],
      },
      {
        key: 'type',
        label: 'Тип',
        description: 'HTML-тип кнопки для форм.',
        control: 'select',
        defaultValue: 'button',
        options: [
          { value: 'button', label: 'Button', description: 'Обычная кнопка без отправки формы.' },
          { value: 'submit', label: 'Submit', description: 'Отправка формы.' },
          { value: 'reset', label: 'Reset', description: 'Сброс значений формы.' },
        ],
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
        key: 'placeholder',
        label: 'Подсказка',
        description: 'Текст, который отображается, когда поле пустое.',
        control: 'text',
        defaultValue: 'Введите значение',
        placeholder: 'Например: Email',
      },
      {
        key: 'inputType',
        label: 'Тип поля',
        description: 'Определяет формат вводимых данных.',
        control: 'select',
        defaultValue: 'text',
        options: [
          { value: 'text', label: 'Текст', description: 'Стандартный текстовый ввод.' },
          { value: 'email', label: 'Email', description: 'Проверка email-формата.' },
          { value: 'password', label: 'Пароль', description: 'Скрывает вводимые символы.' },
          { value: 'number', label: 'Число', description: 'Разрешены только числа.' },
        ],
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
]

/**
 * Быстрый доступ к метаданным по типу.
 */
export const builderComponentsByType: Record<BuilderComponentType, BuilderComponentMeta> = {
  container: builderComponentsRegistry[0],
  button: builderComponentsRegistry[1],
  input: builderComponentsRegistry[2],
}

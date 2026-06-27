import { promises as fs } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { Project, SyntaxKind } from 'ts-morph'

const rootDir = process.cwd()
const outputPath = path.join(rootDir, 'src/entities/builder/model/generatedRegistry.ts')

const project = new Project({
  tsConfigFilePath: path.join(rootDir, 'tsconfig.app.json'),
})

const registryFile = project.getSourceFile('src/renderer/index.ts')
if (!registryFile) {
  throw new Error('Не удалось найти src/renderer/index.ts')
}

const registerCalls = registryFile
  .getDescendantsOfKind(SyntaxKind.CallExpression)
  .filter((call) => {
    const expression = call.getExpression()
    if (!expression || !expression.isKind(SyntaxKind.PropertyAccessExpression)) {
      return false
    }
    const name = expression.getName()
    const target = expression.getExpression().getText()
    return name === 'register' && target === 'componentsRegistry'
  })

const components = registerCalls.map((call) => {
  const [typeArg, componentArg] = call.getArguments()
  const typeText = typeArg?.isKind(SyntaxKind.StringLiteral)
    ? typeArg.getLiteralText()
    : null
  if (!typeText || !componentArg) {
    return null
  }

  if (!componentArg.isKind(SyntaxKind.PropertyAccessExpression)) {
    return null
  }

  const componentIdentifier = componentArg.getExpression()
  const componentName = componentIdentifier.getText()
  const componentDecl = findVariableDeclaration(componentIdentifier, componentName)
  if (!componentDecl) {
    return null
  }

  const initializer = componentDecl.getInitializerIfKind(SyntaxKind.CallExpression)
  if (!initializer) {
    return null
  }

  const typeArgs = initializer.getTypeArguments()
  const nodeType = typeArgs[0]
  if (!nodeType) {
    return null
  }

  const typeDecl = resolveTypeDeclaration(nodeType)
  if (!typeDecl) {
    return null
  }

  const componentDoc = readJsDoc(typeDecl)
  const title = componentDoc.tags.title ?? componentDoc.description ?? componentName
  const description = componentDoc.tags.description ?? componentDoc.description ?? ''
  const isContainer = readIsContainerFlag(initializer)
  const props = readProps(nodeType.getType())

  return {
    type: typeText,
    title,
    description,
    isContainer,
    props,
  }
}).filter(Boolean)

const payload = `import type { BuilderComponentMeta, BuilderComponentType } from './types'

export const builderComponentsRegistry: BuilderComponentMeta[] = ${JSON.stringify(components, null, 2)}

export const builderComponentsByType: Record<BuilderComponentType, BuilderComponentMeta> = Object.fromEntries(
  builderComponentsRegistry.map(item => [item.type, item]),
)
`

await fs.mkdir(path.dirname(outputPath), { recursive: true })
await fs.writeFile(outputPath, `${payload.trim()}\n`, 'utf-8')

/**
 * Ищет объявление рендерера по имени импортированного идентификатора.
 */
function findVariableDeclaration(identifier, name) {
  const symbol = identifier.getSymbol()
  if (!symbol) {
    return null
  }

  const targetSymbol = symbol.getAliasedSymbol() ?? symbol
  const declarations = targetSymbol.getDeclarations()
  for (const decl of declarations) {
    if (decl.isKind(SyntaxKind.VariableDeclaration) && decl.getName() === name) {
      return decl
    }
  }

  return null
}

/**
 * Разрешает объявление интерфейса или алиаса, описывающего пропсы узла.
 */
function resolveTypeDeclaration(typeNode) {
  const type = typeNode.getType()
  const symbol = type.getSymbol()
  if (!symbol) {
    return null
  }

  const declarations = symbol.getDeclarations()
  for (const decl of declarations) {
    if (decl.isKind(SyntaxKind.InterfaceDeclaration) || decl.isKind(SyntaxKind.TypeAliasDeclaration)) {
      return decl
    }
  }

  return null
}

/**
 * Определяет, является ли компонент контейнером по данным adapter.
 */
function readIsContainerFlag(initializer) {
  const args = initializer.getArguments()
  const options = args[0]?.isKind(SyntaxKind.ObjectLiteralExpression)
    ? args[0]
    : null
  if (!options) {
    return false
  }

  const adapter = options.getProperty('adapter')
  if (!adapter || !adapter.isKind(SyntaxKind.PropertyAssignment)) {
    return false
  }

  const adapterValue = adapter.getInitializerIfKind(SyntaxKind.ObjectLiteralExpression)
  if (!adapterValue) {
    return false
  }

  const isContainerProp = adapterValue.getProperty('isContainer')
  if (!isContainerProp || !isContainerProp.isKind(SyntaxKind.PropertyAssignment)) {
    return false
  }

  const flag = isContainerProp.getInitializer()
  return Boolean(flag && flag.getText() === 'true')
}

/**
 * Собирает схемы пропсов из интерфейса или type literal.
 */
function readProps(type) {
  const props = type.getProperties()

  return props.flatMap((prop) => {
    const declarations = prop.getDeclarations().filter((node) => {
      if (!(node.isKind(SyntaxKind.PropertySignature) || node.isKind(SyntaxKind.PropertyDeclaration))) {
        return false
      }

      return isAllowedDeclaration(node)
    })

    const localDecl = declarations.find(node => isLocalDeclaration(node))
    const decl = localDecl ?? declarations[0]

    if (!decl) {
      return []
    }

    return buildPropSchema(decl, prop.getName())
  })
}

/**
 * Строит описание одного пропса по JSDoc и типу.
 */
function buildPropSchema(prop, name) {
  if (name === 'children') {
    return []
  }

  const doc = readJsDoc(prop)
  const description = doc.description
  const allowEmptyDescription = isRendererDeclaration(prop)
  if (!description && Object.keys(doc.tags).length === 0 && !allowEmptyDescription) {
    return []
  }

  const type = prop.getType()
  const normalizedType = normalizeType(type)
  const aliasName = getTypeAliasName(normalizedType)
  const arrayElementType = getArrayElementType(normalizedType)
  const arrayElementAlias = arrayElementType ? getTypeAliasName(arrayElementType) : null
  if (aliasName === 'ColorField') {
    return [
      pruneUndefined({
        key: name,
        label: doc.tags.label ?? toTitle(name),
        description: description || '',
        control: 'color',
      }),
    ]
  }
  if (aliasName === 'SizeSpec') {
    const sizeOptions = readDiscriminantOptions(normalizedType, 'type')
    return [
      pruneUndefined({
        key: name,
        label: doc.tags.label ?? toTitle(name),
        description: description || '',
        control: 'size',
        options: sizeOptions.length > 0 ? sizeOptions : undefined,
      }),
    ]
  }
  if (arrayElementAlias === 'ShadowBox') {
    return [
      pruneUndefined({
        key: name,
        label: doc.tags.label ?? toTitle(name),
        description: description || '',
        control: 'shadow',
      }),
    ]
  }
  const objectType = getObjectTypeForFields(normalizedType)
  if (objectType && !hasIndexSignature(objectType)) {
    const fields = readNestedProps(objectType)
    if (fields.length > 0) {
      return [
        pruneUndefined({
          key: name,
          label: doc.tags.label ?? toTitle(name),
          description: description || '',
          control: 'group',
          fields,
        }),
      ]
    }
  }
  const control = doc.tags.control ?? inferControl(normalizedType)
  const options = control === 'select'
    ? readOptions(doc.tags.option, normalizedType)
    : undefined
  const defaultValue = parseDefault(doc.tags.default, normalizedType)

  const schema = {
    key: name,
    label: doc.tags.label ?? toTitle(name),
    description: description || '',
    control,
    options,
    defaultValue,
    placeholder: doc.tags.placeholder,
    min: toNumber(doc.tags.min),
    max: toNumber(doc.tags.max),
    step: toNumber(doc.tags.step),
  }

  return [pruneUndefined(schema)]
}

/**
 * Собирает вложенные поля для объектного типа.
 */
function readNestedProps(type) {
  const props = type.getProperties()
  if (props.length === 0) {
    return []
  }

  return props.flatMap((prop) => {
    const decl = prop.getDeclarations().find((node) => {
      if (!(node.isKind(SyntaxKind.PropertySignature) || node.isKind(SyntaxKind.PropertyDeclaration))) {
        return false
      }

      return isAllowedDeclaration(node)
    })

    if (!decl) {
      return []
    }

    return buildPropSchema(decl, prop.getName())
  })
}

/**
 * Читает описание и теги JSDoc для узла AST.
 */
function readJsDoc(node) {
  const docs = node.getJsDocs()
  if (!docs.length) {
    return { description: '', tags: {} }
  }

  const doc = docs[docs.length - 1]
  const description = doc.getDescription().trim()
  const tags = {}

  for (const tag of doc.getTags()) {
    const tagName = tag.getTagName()
    const comment = (tag.getComment() ?? '').toString().trim()
    if (!comment) {
      continue
    }

    if (tagName === 'option') {
      tags.option = tags.option ? [...tags.option, comment] : [comment]
      continue
    }

    tags[tagName] = comment
  }

  return { description, tags }
}

/**
 * Определяет тип контрола по типу значения.
 */
function inferControl(type) {
  if (isObjectLikeType(type) || isArrayType(type)) {
    return 'json'
  }

  if (isBooleanType(type)) {
    return 'boolean'
  }

  if (isNumberType(type)) {
    return 'number'
  }

  if (isStringUnion(type)) {
    return 'select'
  }

  return 'text'
}

/**
 * Проверяет, что тип является массивом.
 */
function isArrayType(type) {
  if (type.isArray()) {
    return true
  }

  if (type.isUnion()) {
    return type.getUnionTypes().some(member => isArrayType(member))
  }

  return type.getText().endsWith('[]')
}

/**
 * Проверяет, что тип является объектом или записью.
 */
function isObjectLikeType(type) {
  if (type.isUnion()) {
    return type.getUnionTypes().some(member => isObjectLikeType(member))
  }

  if (type.isArray()) {
    return false
  }

  if (type.isObject()) {
    return true
  }

  return type.getText().startsWith('{')
}

/**
 * Возвращает объектный тип для построения вложенных полей.
 */
function getObjectTypeForFields(type) {
  if (type.isUnion()) {
    const candidate = type.getUnionTypes().find(member => isObjectLikeType(member) && !isArrayType(member))
    return candidate ?? null
  }

  if (isObjectLikeType(type)) {
    return type
  }

  return null
}

/**
 * Проверяет, что объект является индексным (Record/Map).
 */
function hasIndexSignature(type) {
  return Boolean(type.getStringIndexType() || type.getNumberIndexType())
}

/**
 * Возвращает имя алиаса типа, если оно доступно.
 */
function getTypeAliasName(type) {
  const alias = type.getAliasSymbol()?.getName()
  if (alias) {
    return alias
  }

  return type.getSymbol()?.getName() ?? null
}

/**
 * Возвращает тип элемента массива.
 */
function getArrayElementType(type) {
  if (type.isArray()) {
    return type.getArrayElementType()
  }

  if (type.isUnion()) {
    const candidate = type.getUnionTypes().find(member => member.isArray())
    return candidate ? candidate.getArrayElementType() : null
  }

  return null
}

/**
 * Проверяет, что тип является union строковых литералов.
 */
function isStringUnion(type) {
  if (!type.isUnion()) {
    return false
  }

  return type
    .getUnionTypes()
    .filter(member => !member.isUndefined() && !member.isNull())
    .every(member => member.isStringLiteral())
}

/**
 * Формирует список опций для select-контролов.
 */
function readOptions(rawOptions, type) {
  if (rawOptions && Array.isArray(rawOptions)) {
    return rawOptions.map(parseOption)
  }

  if (isStringUnion(type)) {
    return type
      .getUnionTypes()
      .filter(member => !member.isUndefined() && !member.isNull())
      .map((member) => {
        const value = member.getLiteralValue()
        return {
          value,
          label: String(value),
          description: '',
        }
      })
  }

  return undefined
}

/**
 * Формирует список опций для discriminant-поля union-типа.
 */
function readDiscriminantOptions(type, key) {
  if (!type.isUnion()) {
    return []
  }

  const values = new Set()
  type.getUnionTypes().forEach((member) => {
    const prop = member.getProperty(key)
    if (!prop) {
      return
    }
    const decl = prop.getDeclarations().find((node) => {
      if (!(node.isKind(SyntaxKind.PropertySignature) || node.isKind(SyntaxKind.PropertyDeclaration))) {
        return false
      }

      return isAllowedDeclaration(node)
    })
    if (!decl) {
      return
    }

    const propType = decl.getType()
    if (propType.isStringLiteral()) {
      values.add(propType.getLiteralValue())
    }
  })

  return Array.from(values).map(value => ({
    value,
    label: String(value),
    description: '',
  }))
}

/**
 * Убирает nullable-составляющие из типа.
 */
function normalizeType(type) {
  return type.getNonNullableType()
}

/**
 * Парсит строку @option в структуру значения.
 */
function parseOption(text) {
  const parts = text.split('|').map(part => part.trim()).filter(Boolean)
  if (parts.length >= 2) {
    return {
      value: parts[0],
      label: parts[1],
      description: parts.slice(2).join(' | ').trim(),
    }
  }

  const [value, description] = text.split(' - ').map(part => part.trim())
  return {
    value,
    label: value,
    description: description ?? '',
  }
}

/**
 * Приводит значение @default к типу пропса.
 */
function parseDefault(value, type) {
  if (value === undefined) {
    return undefined
  }

  if (isBooleanType(type)) {
    return value === 'true'
  }

  if (isNumberType(type)) {
    return Number(value)
  }

  if (isQuoted(value)) {
    return value.slice(1, -1)
  }

  return value
}

/**
 * Преобразует имя пропса в читаемый заголовок.
 */
function toTitle(value) {
  return value
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^./, char => char.toUpperCase())
}

/**
 * Преобразует строковое значение в число для числовых тегов.
 */
function toNumber(value) {
  if (value === undefined || value === '') {
    return undefined
  }

  const parsed = Number(value)
  return Number.isNaN(parsed) ? undefined : parsed
}

/**
 * Удаляет поля со значением undefined.
 */
function pruneUndefined(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined),
  )
}

/**
 * Оставляет только объявления из локального кода, исключая lib dom/react.
 */
function isLocalDeclaration(node) {
  const filePath = node.getSourceFile().getFilePath()
  const srcRoot = path.join(rootDir, 'src') + path.sep
  return filePath.startsWith(srcRoot)
}

/**
 * Проверяет, что объявление можно использовать в реестре.
 */
function isAllowedDeclaration(node) {
  if (isLocalDeclaration(node)) {
    return true
  }

  const filePath = node.getSourceFile().getFilePath()
  const rendererRoot = path.join(rootDir, 'node_modules', '@ok', 'bdui-renderer') + path.sep
  return filePath.startsWith(rendererRoot)
}

/**
 * Проверяет, что декларация пришла из @ok/bdui-renderer.
 */
function isRendererDeclaration(node) {
  const filePath = node.getSourceFile().getFilePath()
  const rendererRoot = path.join(rootDir, 'node_modules', '@ok', 'bdui-renderer') + path.sep
  return filePath.startsWith(rendererRoot)
}

/**
 * Проверяет, что тип соответствует boolean.
 */
function isBooleanType(type) {
  if (type.isBoolean() || type.getText() === 'boolean') {
    return true
  }

  if (type.isUnion()) {
    return type.getUnionTypes().some(member => member.isBoolean() || member.getText() === 'boolean')
  }

  return false
}

/**
 * Проверяет, что тип соответствует number.
 */
function isNumberType(type) {
  if (type.isNumber() || type.getText() === 'number') {
    return true
  }

  if (type.isUnion()) {
    return type.getUnionTypes().some(member => member.isNumber() || member.getText() === 'number')
  }

  return false
}

/**
 * Проверяет, является ли строка заключенной в кавычки.
 */
function isQuoted(value) {
  return (value.startsWith('"') && value.endsWith('"')) || (value.startsWith('\'') && value.endsWith('\''))
}

import ts from 'typescript'

const nativeControls = /^(?:button|input|select|option|optgroup|textarea|label|form|fieldset|details|summary|dialog|progress|meter)$/
const controlRoles = /^(?:button|link|checkbox|combobox|dialog|alertdialog|listbox|menu|menubar|menuitem(?:checkbox|radio)?|option|radio|radiogroup|searchbox|slider|spinbutton|switch|tab|tablist|textbox|tooltip|tree|treeitem)$/
const interactionProps = /^(?:onClick|onDoubleClick|onKeyDown|onKeyUp|onPointerDown|onMouseDown|onContextMenu|tabIndex|contentEditable)$/

export function rawJsxControl(element, source, imported) {
  const tag = element.tagName.getText(source)
  const animated = imported?.module === 'framer-motion' && /^motion\.[a-z]/.test(imported.name)
  const htmlTag = animated ? imported.name.split('.')[1] : tag
  const attrs = element.attributes.properties.filter(ts.isJsxAttribute)
  const role = attrs.find(attr => attr.name.getText(source) === 'role')
  const interactive = attrs.some(attr => interactionProps.test(attr.name.getText(source)))
  const roleValue = role?.initializer && ts.isStringLiteral(role.initializer) ? role.initializer.text : ''
  if (nativeControls.test(htmlTag)
    || (htmlTag === 'a' && attrs.some(attr => attr.name.getText(source) === 'href'))
    || (/^[a-z][\w-]*$/.test(htmlTag) && (interactive || controlRoles.test(roleValue) || Boolean(role?.initializer && !roleValue)))) {
    return `<${tag}>${role ? ' ' + role.getText(source) : ''}`
  }
}

export function rawCreatedControl(node, source) {
  if (ts.isCallExpression(node) && node.arguments[0] && ts.isStringLiteral(node.arguments[0])
    && /(?:^|\.)createElement$/.test(node.expression.getText(source))
    && nativeControls.test(node.arguments[0].text)) {
    return node.expression.getText(source) + '(' + node.arguments[0].getText(source) + ')'
  }
}

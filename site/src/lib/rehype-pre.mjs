// Code blocks scroll horizontally on small screens: make each one a keyboard
// stop with an accessible name, so its overflow can be read without a mouse.
export function focusablePre() {
  return (tree) => {
    const visit = (node) => {
      if (node.type === 'element' && node.tagName === 'pre') {
        node.properties = { ...node.properties, tabIndex: 0, role: 'region', ariaLabel: 'Code' }
      }
      for (const child of node.children ?? []) visit(child)
    }
    visit(tree)
  }
}

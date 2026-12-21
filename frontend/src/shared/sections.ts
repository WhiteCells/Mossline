export const adminBase = '/admin'
export const adminPath = new RegExp(`^${adminBase}(?:/|$)`)

export const site = { storageKey: 'mossline-theme', base: '/' }
export const admin = {
  storageKey: 'mossline-admin-theme',
  base: `${adminBase}/`,
}

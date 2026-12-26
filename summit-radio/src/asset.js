// Files carry a fingerprint in the package. The build fills in the table.
const table = typeof NAMES === 'undefined' ? {} : NAMES
export const asset = k => './' + (table[k] || k)

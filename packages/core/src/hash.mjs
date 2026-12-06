import { createHash } from 'node:crypto'

export const sha256 = (data) => createHash('sha256').update(data).digest('hex')
export const lf = (s) => s.replace(/\r\n/g, '\n')
export const SHA256 = /^[0-9a-f]{64}$/

/** Deterministic JSON: two-space indent, trailing newline. */
export const json = (value) => `${JSON.stringify(value, null, 2)}\n`

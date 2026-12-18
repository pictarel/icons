// Path geometry for 24 x 24 icon masters: parsing, absolute coordinates,
// mirroring, deterministic serialization and bounds. No dependencies.
// Ported from the earlier library's normalizer, where it was proven on the first
// 146 Registre masters.

export const GRID = 24

const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 }

export function parsePath(d, fail) {
  const out = []
  const re = /([MLHVCSQTAZmlhvcsqtaz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g
  let cmd = null
  let nums = []
  const flush = () => {
    if (!cmd) return
    const n = ARGS[cmd.toUpperCase()]
    if (n === 0) { out.push([cmd]); return }
    if (nums.length === 0 || nums.length % n !== 0) fail(`command ${cmd}: ${nums.length} number(s)`)
    for (let i = 0; i < nums.length; i += n) {
      let c = cmd
      if (i > 0 && (cmd === 'M' || cmd === 'm')) c = cmd === 'M' ? 'L' : 'l'
      out.push([c, ...nums.slice(i, i + n)])
    }
  }
  const leftover = d.replace(re, '').replace(/[\s,]/g, '')
  if (leftover) fail(`path: unexpected characters "${leftover.slice(0, 20)}"`)
  // Arc flags are a single character and may be glued to each other and to the
  // next coordinate ("0110" = flags 0 and 1, then x = 10): the first character is
  // the flag, the rest of the token is read again as what follows.
  const tokens = []
  for (const m of d.matchAll(re)) tokens.push(m[1] ?? m[2])
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (/^[a-zA-Z]$/.test(t)) { flush(); cmd = t; nums = []; continue }
    if (!cmd) fail('path without an initial command')
    if (cmd.toUpperCase() === 'A') {
      const pos = nums.length % 7
      if (pos === 3 || pos === 4) {
        if (t[0] !== '0' && t[0] !== '1') fail(`arc flag "${t}": 0 or 1 expected`)
        nums.push(Number(t[0]))
        if (t.length > 1) tokens.splice(i + 1, 0, t.slice(1))
        continue
      }
    }
    nums.push(Number(t))
  }
  flush()
  if (!out.length || out[0][0].toUpperCase() !== 'M') fail('a path starts with M')
  return out
}

/** Every command in absolute coordinates (H and V are kept). */
export function absolutize(cmds) {
  let x = 0, y = 0, sx = 0, sy = 0
  const out = []
  for (const [c, ...a] of cmds) {
    const rel = c === c.toLowerCase() && c !== 'z'
    const C = c.toUpperCase()
    const ax = (v) => (rel ? x + v : v)
    const ay = (v) => (rel ? y + v : v)
    switch (C) {
      case 'M': x = ax(a[0]); y = ay(a[1]); sx = x; sy = y; out.push(['M', x, y]); break
      case 'L': x = ax(a[0]); y = ay(a[1]); out.push(['L', x, y]); break
      case 'H': x = rel ? x + a[0] : a[0]; out.push(['H', x]); break
      case 'V': y = rel ? y + a[0] : a[0]; out.push(['V', y]); break
      case 'C': { const p = [ax(a[0]), ay(a[1]), ax(a[2]), ay(a[3]), ax(a[4]), ay(a[5])]; out.push(['C', ...p]); x = p[4]; y = p[5]; break }
      case 'S': { const p = [ax(a[0]), ay(a[1]), ax(a[2]), ay(a[3])]; out.push(['S', ...p]); x = p[2]; y = p[3]; break }
      case 'Q': { const p = [ax(a[0]), ay(a[1]), ax(a[2]), ay(a[3])]; out.push(['Q', ...p]); x = p[2]; y = p[3]; break }
      case 'T': x = ax(a[0]); y = ay(a[1]); out.push(['T', x, y]); break
      case 'A': { const ex = ax(a[5]), ey = ay(a[6]); out.push(['A', a[0], a[1], a[2], a[3], a[4], ex, ey]); x = ex; y = ey; break }
      case 'Z': out.push(['Z']); x = sx; y = sy; break
    }
  }
  return out
}

/** Horizontal mirror inside the 24 grid: x -> 24 - x, arcs swept the other way. */
export function mirrorX(abs) {
  return abs.map(([c, ...a]) => {
    switch (c) {
      case 'M': case 'L': case 'T': return [c, GRID - a[0], a[1]]
      case 'H': return [c, GRID - a[0]]
      case 'V': return [c, a[0]]
      case 'C': return [c, GRID - a[0], a[1], GRID - a[2], a[3], GRID - a[4], a[5]]
      case 'S': case 'Q': return [c, GRID - a[0], a[1], GRID - a[2], a[3]]
      case 'A': return [c, a[0], a[1], -a[2], a[3], a[4] ? 0 : 1, GRID - a[5], a[6]]
      default: return [c]
    }
  })
}

const num = (v) => {
  const r = Math.round(v * 1000) / 1000
  const s = (Object.is(r, -0) ? 0 : r).toString()
  return s.startsWith('0.') ? s.slice(1) : s.startsWith('-0.') ? `-${s.slice(2)}` : s
}

/** Deterministic, compact serialization (absolute, minimal separators). */
export function serialize(abs) {
  let out = ''
  for (const [c, ...a] of abs) {
    out += c
    let first = true
    for (const v of a) {
      const s = num(v)
      if (!first && !s.startsWith('-')) out += ' '
      out += s
      first = false
    }
  }
  return out
}

/** Approximate bounds (vertices, control points, sampled arc extremes). */
export function bounds(abs) {
  const xs = [], ys = []
  let x = 0, y = 0
  const push = (px, py) => { xs.push(px); ys.push(py) }
  for (const [c, ...a] of abs) {
    switch (c) {
      case 'M': case 'L': case 'T': x = a[0]; y = a[1]; push(x, y); break
      case 'H': x = a[0]; push(x, y); break
      case 'V': y = a[0]; push(x, y); break
      case 'C': push(a[0], a[1]); push(a[2], a[3]); x = a[4]; y = a[5]; push(x, y); break
      case 'S': case 'Q': push(a[0], a[1]); x = a[2]; y = a[3]; push(x, y); break
      case 'A': {
        for (const [px, py] of sampleArc(x, y, ...a)) push(px, py)
        x = a[5]; y = a[6]; break
      }
    }
  }
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) }
}

function sampleArc(x1, y1, rx, ry, phi, large, sweep, x2, y2) {
  rx = Math.abs(rx); ry = Math.abs(ry)
  // Coincident endpoints: the arc is omitted (SVG 1.1, F.6.2), nothing to sample.
  if (x1 === x2 && y1 === y2) return []
  if (!rx || !ry) return [[x2, y2]]
  const r = (phi * Math.PI) / 180
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2
  const xp = Math.cos(r) * dx + Math.sin(r) * dy
  const yp = -Math.sin(r) * dx + Math.cos(r) * dy
  const lambda = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry)
  if (lambda > 1) { rx *= Math.sqrt(lambda); ry *= Math.sqrt(lambda) }
  const sign = large === sweep ? -1 : 1
  const num2 = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp
  const coef = sign * Math.sqrt(Math.max(0, num2 / (rx * rx * yp * yp + ry * ry * xp * xp)))
  const cxp = (coef * rx * yp) / ry, cyp = (-coef * ry * xp) / rx
  const cx = Math.cos(r) * cxp - Math.sin(r) * cyp + (x1 + x2) / 2
  const cy = Math.sin(r) * cxp + Math.cos(r) * cyp + (y1 + y2) / 2
  const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry)
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry)
  if (!sweep && dt > 0) dt -= 2 * Math.PI
  if (sweep && dt < 0) dt += 2 * Math.PI
  const pts = []
  for (let i = 0; i <= 24; i++) {
    const t = t1 + (dt * i) / 24
    pts.push([cx + rx * Math.cos(r) * Math.cos(t) - ry * Math.sin(r) * Math.sin(t), cy + rx * Math.sin(r) * Math.cos(t) + ry * Math.cos(r) * Math.sin(t)])
  }
  return pts
}


// A small engine that understands the part of the Firestore rules language used in firestore.rules.
// With it we can play whole games against the REAL rules file in Node, without Java or a Google account.
export class Ts { constructor(ms) { this.ms = ms; } toMillis() { return this.ms; } }
class Dur { constructor(ms) { this.ms = ms; } }
class PathV { constructor(p) { this.p = p; } }
class RuleErr extends Error {}
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Ts) && !(v instanceof Dur) && !(v instanceof PathV) && !v.__set && !v.__fn && !v.__diff;

function lex(src) {
  const out = []; let i = 0; src = src.replace(/\/\/[^\n]*/g, m => (m.startsWith('///') ? m : ' '.repeat(m.length)));
  const re = /\s+|'((?:[^'\\]|\\.)*)'|(\d+)|([A-Za-z_]\w*)|(\$\()|(&&|\|\||==|!=|<=|>=|[-+*%/<>!?:.,;()[\]{}=])/gy;
  while (i < src.length) { re.lastIndex = i; const m = re.exec(src); if (!m) throw Error('rules: cannot read near ' + src.slice(i, i + 40)); i = re.lastIndex; if (m[1] !== undefined) out.push({ t: 's', v: m[1] }); else if (m[2]) out.push({ t: 'n', v: Number(m[2]) }); else if (m[3]) out.push({ t: 'id', v: m[3] }); else if (m[4]) out.push({ t: '$(' }); else if (m[5]) out.push({ t: m[5] }); }
  return out;
}
export function parseRules(src) {
  const T = lex(src); let i = 0; const at = (t, v) => T[i] && T[i].t === t && (v === undefined || T[i].v === v), eat = (t, v) => { if (!at(t, v)) throw Error(`rules: expected ${v || t}, found ${JSON.stringify(T[i])} at token ${i}`); return T[i++]; }, word = w => at('id', w) && !!++i;
  const expr = () => { const c = or(); if (at('?')) { i++; const a = expr(); eat(':'); return ['?', c, a, expr()]; } return c; };
  const or = () => { let l = and(); while (at('||')) { i++; l = ['||', l, and()]; } return l; };
  const and = () => { let l = cmp(); while (at('&&')) { i++; l = ['&&', l, cmp()]; } return l; };
  const cmp = () => { let l = sum(); for (;;) { const o = T[i]?.t === 'id' ? T[i].v : T[i]?.t; if (['==', '!=', '<', '>', '<=', '>=', 'in', 'is'].includes(o)) { i++; l = [o, l, o === 'is' ? ['str', eat('id').v] : sum()]; } else return l; } };
  const sum = () => { let l = mul(); while (at('+') || at('-')) { const o = T[i++].t; l = [o, l, mul()]; } return l; };
  const mul = () => { let l = un(); while (at('*') || at('%')) { const o = T[i++].t; l = [o, l, un()]; } return l; };
  const un = () => { if (at('!')) { i++; return ['!', un()]; } return post(); };
  const post = () => { let e = prim(); for (;;) { if (at('.')) { i++; e = ['.', e, eat('id').v]; } else if (at('[')) { i++; const k = expr(); eat(']'); e = ['[]', e, k]; } else if (at('(')) { i++; const a = []; while (!at(')')) { a.push(expr()); if (!at(')')) eat(','); } i++; e = ['call', e, a]; } else return e; } };
  const prim = () => {
    if (at('s')) return ['str', T[i++].v]; if (at('n')) return ['num', T[i++].v]; if (at('(')) { i++; const e = expr(); eat(')'); return e; } if (at('[')) { i++; const a = []; while (!at(']')) { a.push(expr()); if (!at(']')) eat(','); } i++; return ['list', a]; }
    if (at('/')) { const parts = []; while (at('/')) { i++; if (at('$(')) { i++; parts.push(expr()); eat(')'); } else if (at('(')) { throw Error('path'); } else parts.push(['str', eat('id').v]); } return ['path', parts]; }
    const v = eat('id').v; return v === 'true' ? ['lit', true] : v === 'false' ? ['lit', false] : v === 'null' ? ['lit', null] : ['var', v];
  };
  const fn = () => { const name = eat('id').v, args = []; eat('('); while (!at(')')) { args.push(eat('id').v); if (!at(')')) eat(','); } i++; eat('{'); const lets = []; while (word('let')) { const n = eat('id').v; eat('='); lets.push([n, expr()]); eat(';'); } if (lets.length > 10) throw Error('rules: more than 10 lets in ' + name); if (!word('return')) throw Error('return'); const body = expr(); if (at(';')) i++; eat('}'); return { name, args, lets, body }; };
  const block = pattern => { const b = { pattern, fns: {}, allow: [], kids: [] }; eat('{'); while (!at('}')) { if (word('function')) { const f = fn(); b.fns[f.name] = f; } else if (word('allow')) { const ops = [eat('id').v]; while (at(',')) { i++; ops.push(eat('id').v); } let e = ['lit', true]; if (at(':')) { i++; if (!word('if')) throw Error('if'); e = expr(); } eat(';'); b.allow.push({ ops, e }); } else if (word('match')) b.kids.push(matchBlock()); else throw Error('rules: unexpected ' + JSON.stringify(T[i])); } i++; return b; };
  const matchBlock = () => { const p = []; while (at('/')) { i++; if (at('{')) { i++; p.push({ v: eat('id').v }); eat('}'); } else p.push(eat('id').v); } return block(p); };
  eat('id', 'rules_version'); eat('='); eat('s'); eat(';'); eat('id', 'service'); eat('id', 'cloud'); eat('.'); eat('id', 'firestore'); const root = block([]); if (i < T.length) throw Error('rules: something after the end'); return root;
}
const eq = (a, b) => a instanceof Ts || b instanceof Ts ? a instanceof Ts && b instanceof Ts && a.ms === b.ms : Array.isArray(a) ? Array.isArray(b) && a.length === b.length && a.every((x, i) => eq(x, b[i])) : isMap(a) ? isMap(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => k in b && eq(a[k], b[k])) : a === b;
const OPS = { get: ['read', 'get'], list: ['read', 'list'], create: ['write', 'create'], update: ['write', 'update'], delete: ['write', 'delete'] };

// before/after: path -> data (or undefined). Returns true when a rule allows it.
export function allowed(root, { op, path, auth, time, before, after }) {
  const reads = new Set(); const doc = d => (d === undefined ? null : { data: d, id: path.split('/').pop() });
  const request = { auth: auth ? { uid: auth.uid, token: auth.token || {} } : null, time, resource: doc(op === 'delete' ? undefined : after(path)) }, resource = doc(before(path));
  const fetchDoc = (get, p) => { const q = p.p.replace(/^databases\/[^/]+\/documents\//, ''); reads.add(q); if (reads.size > 20) throw new RuleErr('too many reads'); return get(q); };
  const run = (e, env) => {
    const R = x => run(x, env), num = v => { if (v instanceof Ts || v instanceof Dur || typeof v === 'number') return v; throw new RuleErr('not a number'); };
    switch (e[0]) {
      case 'lit': case 'str': case 'num': return e[1]; case 'list': return e[1].map(R);
      case 'path': return new PathV(e[1].map(x => { const v = R(x); if (typeof v !== 'string' || !v) throw new RuleErr('bad path part'); return v; }).join('/'));
      case 'var': { let s = env; while (s) { if (e[1] in s.vars) return s.vars[e[1]]; if (s.fns[e[1]]) return { __fn: s.fns[e[1]], scope: s }; s = s.up; } if (e[1] in BUILTIN) return { __fn: BUILTIN[e[1]] }; throw Error('rules: unknown name ' + e[1]); }
      case '?': { const c = R(e[1]); if (typeof c !== 'boolean') throw new RuleErr('?'); return R(c ? e[2] : e[3]); }
      case '&&': case '||': { const stop = e[0] === '||'; let err; for (const x of [e[1], e[2]]) { try { const v = R(x); if (typeof v !== 'boolean') throw new RuleErr('not a boolean'); if (v === stop) return stop; } catch (q) { if (!(q instanceof RuleErr)) throw q; err = q; } } if (err) throw err; return !stop; }
      case '!': { const v = R(e[1]); if (typeof v !== 'boolean') throw new RuleErr('!'); return !v; }
      case '==': return eq(R(e[1]), R(e[2])); case '!=': return !eq(R(e[1]), R(e[2]));
      case 'in': { const v = R(e[1]), c = R(e[2]); if (Array.isArray(c)) return c.some(x => eq(x, v)); if (isMap(c)) return v in c; throw new RuleErr('in'); }
      case 'is': { const v = R(e[1]); return { string: typeof v === 'string', int: Number.isInteger(v), list: Array.isArray(v), bool: typeof v === 'boolean', map: isMap(v), timestamp: v instanceof Ts }[e[2][1]]; }
      case '<': case '>': case '<=': case '>=': { const a = num(R(e[1])), b = num(R(e[2])); if (a.constructor !== b.constructor) throw new RuleErr('cannot compare'); const x = a.ms ?? a, y = b.ms ?? b; return { '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[e[0]]; }
      case '+': { const a = R(e[1]), b = R(e[2]); if (typeof a === 'string' && typeof b === 'string') return a + b; if (a instanceof Ts && b instanceof Dur) return new Ts(a.ms + b.ms); if (typeof num(a) === 'number' && typeof num(b) === 'number') return a + b; throw new RuleErr('+'); }
      case '-': case '*': case '%': { const a = R(e[1]), b = R(e[2]); if (typeof a !== 'number' || typeof b !== 'number' || (e[0] === '%' && b === 0)) throw new RuleErr(e[0]); return e[0] === '-' ? a - b : e[0] === '*' ? a * b : a % b; }
      case '[]': { const o = R(e[1]), k = R(e[2]); if (Array.isArray(o) ? !(k in o) : !isMap(o) || typeof k !== 'string' || !(k in o)) throw new RuleErr('no key ' + k); return o[k]; }
      case '.': { if (e[1][0] === 'var' && e[1][1] === 'duration') return { __fn: BUILTIN['duration.' + e[2]] }; const o = R(e[1]); if (isMap(o) && Object.hasOwn(o, e[2])) return o[e[2]]; throw new RuleErr('no field ' + e[2]); }
      case 'call': {
        const c = e[1]; const args = e[2].map(R);
        if (c[0] === '.' && !(c[1][0] === 'var' && c[1][1] === 'duration')) return method(R(c[1]), c[2], args);
        const f = R(c); if (typeof f.__fn === 'function') return f.__fn(...args); const F = f.__fn; if (args.length !== F.args.length) throw Error('rules: arguments of ' + F.name);
        const s = { vars: Object.fromEntries(F.args.map((a, i) => [a, args[i]])), fns: {}, up: f.scope }; for (const [n, x] of F.lets) { try { const v = run(x, s); s.vars[n] = v; } catch (q) { throw q; } } return run(F.body, s);
      }
    }
    throw Error('rules: ' + e[0]);
  };
  const method = (o, m, a) => {
    if (o && o.__set) { if (m === 'hasOnly') return [...o.__set].every(x => a[0].includes(x)); if (m === 'size') return o.__set.size; }
    if (o && o.__diff) { const [x, y] = o.__diff; if (m === 'affectedKeys') return { __set: new Set([...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => !(k in x) || !(k in y) || !eq(x[k], y[k]))) }; }
    if (typeof o === 'string') { if (m === 'size') return o.length; if (m === 'lower') return o.toLowerCase(); if (m === 'matches') return new RegExp(`^(?:${a[0]})$`).test(o); }
    if (Array.isArray(o)) { if (m === 'size') return o.length; if (m === 'concat') return o.concat(a[0]); }
    if (isMap(o)) { if (m === 'get') return a[0] in o ? o[a[0]] : a[1]; if (m === 'keys') return { __set: new Set(Object.keys(o)) }; if (m === 'diff') return { __diff: [a[0], o] }; if (m === 'size') return Object.keys(o).length; }
    throw new RuleErr('no method ' + m);
  };
  const found = get => p => { const d = fetchDoc(get, p); if (d === undefined) throw new RuleErr('missing ' + p.p); return { data: d }; };
  const BUILTIN = { get: found(before), getAfter: found(after), exists: p => fetchDoc(before, p) !== undefined, existsAfter: p => fetchDoc(after, p) !== undefined, string: v => { if (v instanceof Ts || isMap(v)) throw new RuleErr('string'); return String(v); }, 'duration.value': (n, u) => { if (!Number.isInteger(n)) throw new RuleErr('duration'); return new Dur(n * { s: 1000, m: 60000, h: 3600000 }[u]); } };
  const parts = `databases/(default)/documents/${path}`.split('/');
  const walk = (b, rest, up) => {
    const vars = {}; if (b.pattern.length > rest.length) return false; for (let i = 0; i < b.pattern.length; i++) { const p = b.pattern[i]; if (p.v) vars[p.v] = rest[i]; else if (p !== rest[i]) return false; }
    const env = { vars, fns: b.fns, up }, left = rest.slice(b.pattern.length);
    if (!left.length) for (const r of b.allow) if (r.ops.some(o => OPS[op].includes(o))) { try { if (run(r.e, env) === true) return true; } catch (q) { if (!(q instanceof RuleErr)) throw q; if (process.env.RULES_DEBUG) console.log('     rule error:', op, path, q.message); } }
    return left.length ? b.kids.some(k => walk(k, left, env)) : false;
  };
  return walk(root, parts, { vars: { request, resource }, fns: {}, up: null });
}

const steps = n => { let s = 0; while (n !== 1) { n = n % 2 ? 3 * n + 1 : n / 2; s++; } return s; };
const PROG = {
  loop: { name: 'Loop with a condition (hard)', py: v => `n = ${v.n}\nsteps = 0\nwhile n != 1:\n    if n % 2 == 0:\n        n = n // 2\n    else:\n        n = 3 * n + 1\n    steps += 1\nprint(steps)`,
    js: v => `let n = ${v.n};\nlet steps = 0;\nwhile (n !== 1) {\n  if (n % 2 === 0) {\n    n = n / 2;\n  } else {\n    n = 3 * n + 1;\n  }\n  steps++;\n}\nconsole.log(steps);`,
    cpp: v => `int n = ${v.n};\nint steps = 0;\nwhile (n != 1) {\n  if (n % 2 == 0)\n    n = n / 2;\n  else\n    n = 3 * n + 1;\n  steps++;\n}\ncout << steps;`,
    make: r => ({ n: r.pick([7, 9, 11, 12, 13, 14, 15, 17, 18, 19, 22, 28]) }), run: v => steps(v.n), hint: (v, t) => t('Write down n after every turn of the loop and count the turns until it is 1.') },
  sum: { name: 'Adding in a loop (easy)', py: v => `total = 0\nfor i in range(1, ${v.a + 1}):\n    total = total + i * ${v.k}\nprint(total)`,
    js: v => `let total = 0;\nfor (let i = 1; i <= ${v.a}; i++) {\n  total = total + i * ${v.k};\n}\nconsole.log(total);`, cpp: v => `int total = 0;\nfor (int i = 1; i <= ${v.a}; i++) {\n  total = total + i * ${v.k};\n}\ncout << total;`,
    make: r => ({ a: r.int(4, 8), k: r.int(2, 5) }), run: v => v.a * (v.a + 1) / 2 * v.k, hint: (v, t) => t('i goes 1, 2, 3 ... {a}. Write the total after each turn.', { a: v.a }) },
  list: { name: 'List and a condition (medium)', py: v => `numbers = [${v.l.join(', ')}]\nresult = 0\nfor x in numbers:\n    if x > ${v.t}:\n        result = result + x\n    else:\n        result = result - 1\nprint(result)`,
    js: v => `const numbers = [${v.l.join(', ')}];\nlet result = 0;\nfor (const x of numbers) {\n  if (x > ${v.t}) {\n    result = result + x;\n  } else {\n    result = result - 1;\n  }\n}\nconsole.log(result);`,
    cpp: v => `int numbers[] = {${v.l.join(', ')}};\nint result = 0;\nfor (int x : numbers) {\n  if (x > ${v.t})\n    result = result + x;\n  else\n    result = result - 1;\n}\ncout << result;`,
    make: r => ({ l: Array.from({ length: 6 }, () => r.int(1, 15)), t: r.int(5, 9) }), run: v => v.l.reduce((s, x) => x > v.t ? s + x : s - 1, 0), hint: (v, t) => t('Only numbers bigger than {t} are added. Every other number takes away 1.', { t: v.t }) }
};
export default {
  id: 'trace', name: 'What does the code print?', group: 'Computing', icon: 'code', level: 'hard',
  blurb: 'A short program with different numbers for each team. They run it in their heads.',
  fields: [
    { k: 'prog', label: 'Program', type: 'select', options: Object.entries(PROG).map(([k, v]) => [k, v.name]) },
    { k: 'lang', label: 'Language', type: 'select', options: [['py', 'Python'], ['js', 'JavaScript'], ['cpp', 'C++']] }],
  defaults: { prog: 'loop', lang: 'py' },
  check: () => [],
  make(c, { rng, t }) {
    const p = PROG[c.prog] || PROG.loop, v = p.make(rng), a = String(p.run(v));
    return { blocks: [{ t: 'text', v: t('What does this program print?') }, { t: 'code', v: p[c.lang || 'py'](v) }], answers: [a], shown: a, hint: p.hint(v, t), input: { mode: 'text', number: true } };
  }
};

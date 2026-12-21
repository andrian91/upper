/* Uji cepat mesin komentar tanpa database: npm test */
'use strict';
const assert = require('assert');
const E = require('../src/services/comment');
const P = require('../src/services/presets');
const st = { name: 'Aisyah Putri', nick: 'Aisyah', gender: 'she' };
const mk = (kind, title) => ({ id: 1, kind, title, arTitle: P.AR_TITLE[kind] || '', style: 'verb', comps: P.presetComps(kind).map((c, i) => Object.assign({ id: i + 1, subs: [] }, c)) });

const gen = mk('general', 'CHEMISTRY');
const c1 = E.autoComment(gen, st, { ratings: { 1: 'A', 2: 'B' }, scores: {} });
assert(c1.includes('Aisyah') && /Chemistry/.test(c1), 'general'); console.log('general :', c1);

const ar = mk('arabic', 'ARABIC');
const c2 = E.autoComment(ar, st, { ratings: { 1: 'A', 2: 'C', 3: 'B' } });
assert(E.arMajority(c2), 'arabic'); console.log('arabic  :', c2);

const tf = mk('tahfizh', 'TAHFIZH');
const c3 = E.autoComment(tf, st, { ratings: { '1#0': 'A', '1#1': 'B', '1#2': 'A', '2#0': 'C' } });
assert(/سورة|سور/.test(c3), 'tahfizh'); console.log('tahfizh :', c3);

const sed = mk('sed', 'SOCIAL EMOTIONAL DEVELOPMENT');
const c4 = E.autoComment(sed, { name: 'Bima', nick: 'Bima', gender: 'he' }, { ratings: { 1: 'A', 2: 'A', 3: 'B', 4: 'C', 5: 'B' } });
assert(c4.startsWith('Bima'), 'sed'); console.log('sed     :', c4);

const tplS = Object.assign({}, gen, { ctpl: Object.assign({ on: true }, P.ctSample('general')) });
const c5 = E.autoComment(tplS, st, { ratings: { 1: 'A', 2: 'C' } });
assert(c5.includes('Aisyah'), 'template'); console.log('template:', c5);

assert.strictEqual(E.ieltsOverall({ L: 6.5, R: 6.5, W: 5, S: 7 }), '6.5');
assert.strictEqual(E.gradeFromScore(92.6), 'A');
assert.strictEqual(E.commentOf(gen, st, { auto: false, comment: 'manual' }), 'manual');
console.log('\n✓ semua uji lulus');

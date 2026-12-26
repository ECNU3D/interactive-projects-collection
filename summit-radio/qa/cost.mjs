// Where the tokens of a call go: a scripted talk of N turns, with the cache counted.
// node qa/cost.mjs [turns] [think]   think = leave the model's own thinking on, as the platform does
import { Sim } from '../src/sim.js'
import { Talk } from '../src/talk.js'
import { caseOf } from '../src/cases.js'
import { ask, spent } from './deepseek.mjs'
const N = Number(process.argv[2]) || 24, think = process.argv[3] === 'think', size = []
const s = new Sim(caseOf('chen'), 3), t = new Talk(s, async m => { size.push(m.reduce((a, x) => a + x.content.length, 0)); return ask(m, think ? { maxTokens: 2048 } : { thinking: false }) })
const L = ['我是小周，你身边有什么？', '凑近看看。', '转到风吹着右脸，往前走 40 步。看见东西就走到跟前，告诉我是什么。', '你女儿多大了？', '看一眼氧气表。', '等你下来我请你吃面。']
for (let i = 0; i < N; i++) { await t.turn({ said: L[i % 6] }); for (let k = 0; k < 60; k++) s.step(.1); s.queue.length = 0; s.over = null }
// yuan per million at quiet hours: 1 fresh, .02 cached, 4 out. Busy hours cost twice that.
const fen = ((spent.input - spent.cached) * 1 + spent.cached * .02 + spent.output * 4) / 1e4
console.log(think ? '思考' : '不思考', N, '句', JSON.stringify(spent), '最长字符', Math.max(...size), '每句新输入', Math.round((spent.input - spent.cached) / N), '每句输出', Math.round(spent.output / N), '合计分', fen.toFixed(2))

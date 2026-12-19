import test from 'node:test';import assert from 'node:assert/strict';import {quadratic,vertex} from './math.ts';
test('quadratic values and vertex',()=>{assert.equal(quadratic(2,-3,1,2),3);assert.deepEqual(vertex(1,2,3),[-1,2]);assert.equal(vertex(0,2,3),null)});

import { courses, groups, courseIndex } from './data.ts';
import { evaluateExperiment, experiments, project, realRoots, simulate } from './experiments.ts';
import { checkAnswer, parseNumeric } from './answers.ts';
import { emptyData, parseBackup, readLearningData, recordAttempt, storageKey } from './storage.ts';

const boundaries: Record<string, { points: number[]; summary: RegExp }> = {
  algebra: { points: [-4, -4], summary: /距离.*= 0.*x = -4 无定义/ },
  sets: { points: [0, 10, 10], summary: /交集 0，并集 10.*限制/ },
  inequality: { points: [2, 2, -1], summary: /∅.*两根重合/ },
  functions: { points: [0, -5, 5], summary: /退化.*-5x/ },
  exponents: { points: [1, -2, 0.5], summary: /没有互逆.*tᵖ = 4/ },
  trig: { points: [-90], summary: /sin θ ≈ -1，cos θ ≈ 0/ },
  triangles: { points: [3, 4, 90], summary: /第三边 c ≈ 5，面积 S ≈ 6/ },
  vectors: { points: [-4, 4, 0, 0], summary: /u·v = 0.*无法定义投影/ },
  complex: { points: [-3, -4], summary: /模 ≈ 5，乘积坐标 \(1, -7\)/ },
  sequences: { points: [3, -2, -2, 4], summary: /等差第 n 项为 -3.*等比第 n 项为 -24，前 n 项和为 -15/ },
  solid: { points: [3, 4, 6, 360], summary: /体积为 72.*≈ 7\.81/ },
  conics: { points: [1, 0, 3], summary: /1 个实交点：\(0, 3\)/ },
  derivatives: { points: [1, 0], summary: /导数 0.*差商无定义/ },
  probability: { points: [1, 10, 1], summary: /模拟频率为 0%、0%、100%/ },
};

for (const [lesson, entry] of Object.entries(boundaries)) {
  test(`${lesson} 实验正常值、参数两端、无效值和教学边界`, () => {
    const model = experiments[lesson];
    const initial = model.controls.map(control => control.initial);
    for (const values of [initial, model.controls.map(control => control.min), model.controls.map(control => control.max)]) {
      const scene = evaluateExperiment(lesson, values);
      assert.ok(scene.marks.length > 0);
      assert.doesNotMatch(scene.summary, /NaN|Infinity|超出实验/);
      for (const mark of scene.marks) {
        const points = mark.kind === 'path' ? mark.points : [mark.at];
        assert.ok(points.every(point => point.every(Number.isFinite)));
      }
    }
    assert.match(evaluateExperiment(lesson, entry.points).summary, entry.summary);
    assert.deepEqual(evaluateExperiment(lesson, initial.map(() => NaN)).marks, []);
    assert.deepEqual(evaluateExperiment(lesson, initial.map(() => Infinity)).marks, []);
    assert.deepEqual(evaluateExperiment(lesson, []).marks, []);
  });
}

test('符号区间、幂函数退化、圆锥曲线降次和模拟极值', () => {
  assert.match(evaluateExperiment('inequality', [-2, 2, 0]).summary, /恒为零/);
  assert.match(evaluateExperiment('exponents', [0.5, 0, 2]).summary, /都递减/);
  assert.match(evaluateExperiment('conics', [3, 1, 1]).summary, /1 个实交点.*\(-5, -4\)/);
  assert.match(evaluateExperiment('conics', [4, 0, 0]).summary, /1 个实交点：\(0, 0\)/);
  assert.match(evaluateExperiment('conics', [2, 0, 5]).summary, /0 个实交点/);
  assert.deepEqual(realRoots(1, 0, -4), [-2, 2]);
  assert.deepEqual(realRoots(0, 0, 0), []);
  assert.deepEqual(realRoots(NaN, 2, 0), []);
  assert.deepEqual(project(-6, 2, 3, 0), { product: -18, length: -6, point: [-6, -0] });
  assert.deepEqual(simulate(0, 50, 12), { observed: [1, 0, 0], expected: [1, 0, 0] });
  assert.deepEqual(simulate(0.5, 50, 12), simulate(0.5, 50, 12));
  assert.equal(simulate(-1, 50, 12), null);
  assert.equal(simulate(1, 0, 12), null);
});

test('14 个单元与四个专题，前置图无环，题目有解析和答案', () => {
  assert.equal(courses.length, 14);
  assert.equal(courseIndex.size, courses.length);
  assert.equal(Object.keys(experiments).length, courses.length);
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const questionIds = new Set<string>();
  function visit(id: string) {
    if (visited.has(id)) return;
    assert.ok(!visiting.has(id), `循环依赖：${id}`);
    const course = courseIndex.get(id);
    assert.ok(course);
    visiting.add(id);
    course.prerequisites.forEach(visit);
    visiting.delete(id);
    visited.add(id);
  }
  for (const course of courses) {
    visit(course.id);
    assert.ok(groups[course.group] && experiments[course.id]);
    assert.ok(course.concepts.length >= 2 && course.example.steps.length >= 3 && course.mistakes.length > 0);
    assert.deepEqual(new Set(course.questions.map(item => item.difficulty)), new Set(['基础', '综合']));
    for (const question of course.questions) {
      assert.ok(!questionIds.has(question.id) && checkAnswer(question, question.answer));
      if (question.options) assert.ok(question.options[question.answer]);
      assert.ok(question.steps.length >= 2);
      questionIds.add(question.id);
    }
  }
  assert.equal(questionIds.size, 28);
});

test('等价数值、容差与无效输入', () => {
  for (const input of ['0.5', '１／２', '2 ÷ 4', '50%', '5e-1', '√1/2']) assert.equal(parseNumeric(input), 0.5);
  assert.equal(parseNumeric('−√16'), -4);
  assert.equal(parseNumeric('sqrt(16)/2'), 2);
  for (const input of ['1/0', '1/2/3', '1e999', '', '1 2', '0x10', 'Math.random()', 'NaN']) assert.equal(parseNumeric(input), null);
  const numeric = courses[0].questions[1];
  assert.ok(checkAnswer(numeric, numeric.answer + 0.000001));
  assert.ok(!checkAnswer(numeric, numeric.answer + 0.001));
  assert.ok(!checkAnswer(numeric, NaN));
});

test('本地记录、备份往返、旧版迁移和校验', () => {
  const id = courses[0].questions[0].id;
  const fresh = emptyData();
  assert.deepEqual(readLearningData({ getItem: () => null }), fresh);
  const updated = recordAttempt(recordAttempt({
    ...fresh, visited: ['algebra'], completed: ['algebra'], last: 'algebra', favorites: ['algebra'],
  }, id, false), id, true);
  assert.deepEqual(updated.attempts[id], { attempts: 2, wrong: 1, mastered: false });
  assert.deepEqual(parseBackup(JSON.stringify(updated)), updated);
  assert.deepEqual(readLearningData({ getItem: key => key === storageKey ? JSON.stringify(updated) : null }), updated);
  assert.deepEqual(parseBackup('{"version":0,"theme":"light"}'), { ...fresh, theme: 'light' });
  assert.throws(() => parseBackup('{"version":99}'));
  assert.throws(() => parseBackup(JSON.stringify({ ...updated, completed: ['algebra', 'unknown'] })));
  assert.throws(() => parseBackup(JSON.stringify({ ...updated, visited: [] })));
  assert.throws(() => parseBackup(JSON.stringify({ ...updated, attempts: { [id]: { attempts: 0, wrong: 4, mastered: false } } })));
  assert.throws(() => parseBackup(JSON.stringify({ ...updated, attempts: { ['__proto__']: { attempts: 1, wrong: 1, mastered: false } } })));
});

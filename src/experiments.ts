import { quadratic, vertex } from './math.ts';

export type Point = readonly [number, number];
type Tone = 'blue' | 'orange' | 'green' | 'muted';
type Mark =
  | { kind: 'path'; points: Point[]; tone: Tone; dashed?: boolean }
  | { kind: 'point'; at: Point; tone: Tone; open?: boolean }
  | { kind: 'label'; at: Point; text: string; tone: Tone }
  | { kind: 'circle'; at: Point; radius: number; tone: Tone }
  | { kind: 'bar'; at: Point; width: number; tone: Tone };

export interface Scene {
  summary: string;
  marks: Mark[];
  xLabel?: string;
  yLabel?: string;
  bounds?: readonly [number, number, number, number];
  equalScale?: boolean;
}

interface Control { name: string; min: number; max: number; initial: number; step: number }
interface Model {
  title: string;
  hint: string;
  controls: Control[];
  evaluate: (values: readonly number[]) => Scene;
}

const path = (points: Point[], tone: Tone = 'blue', dashed = false): Mark => ({ kind: 'path', points, tone, dashed });
const dot = (at: Point, tone: Tone = 'blue', open = false): Mark => ({ kind: 'point', at, tone, open });
const label = (at: Point, text: string, tone: Tone = 'muted'): Mark => ({ kind: 'label', at, text, tone });
const circle = (at: Point, radius: number, tone: Tone): Mark => ({ kind: 'circle', at, radius, tone });
const control = (name: string, min: number, max: number, initial: number, step = 1): Control => ({ name, min, max, initial, step });
const origin: Point = [0, 0];
const degree = Math.PI / 180;
const tau = 2 * Math.PI;

export function format(value: number) {
  return Number.isFinite(value) ? String(Number(value.toFixed(3))) : '无定义';
}

function coords([x, y]: Point) {
  return `(${format(x)}, ${format(y)})`;
}

function sample(f: (x: number) => number, start: number, end: number, tone: Tone = 'blue') {
  return path(Array.from({ length: 161 }, (_, i) => {
    const x = start + (end - start) * i / 160;
    return [x, f(x)] as const;
  }), tone);
}

function arc(f: (t: number) => Point, start = 0, end = tau, tone: Tone = 'blue') {
  return path(Array.from({ length: 121 }, (_, i) => f(start + (end - start) * i / 120)), tone);
}

function ticks(values: number[], suffix = '') {
  return values.map(x => label([x, -0.35], `${format(x)}${suffix}`));
}

function arrow(from: Point, to: Point, tone: Tone): Mark[] {
  const [x, y] = to;
  const length = Math.hypot(x - from[0], y - from[1]);
  if (length === 0) return [dot(to, tone)];
  const angle = Math.atan2(y - from[1], x - from[0]);
  const size = Math.min(0.32, length / 3);
  const corner = (offset: number): Point => [x - size * Math.cos(angle + offset), y - size * Math.sin(angle + offset)];
  return [path([from, to], tone), path([corner(-0.46), to, corner(0.46)], tone)];
}

export function realRoots(a: number, b: number, c: number) {
  if (![a, b, c].every(Number.isFinite)) return [];
  if (Math.abs(a) < 1e-10) return Math.abs(b) < 1e-10 ? [] : [-c / b];
  const d = b * b - 4 * a * c;
  if (d < -1e-10) return [];
  if (Math.abs(d) <= 1e-10) return [-b / (2 * a)];
  const q = -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(d));
  return [q / a, c / q].sort((first, second) => first - second);
}

export function project(ux: number, uy: number, vx: number, vy: number) {
  const square = vx * vx + vy * vy;
  const product = ux * vx + uy * vy;
  if (!Number.isFinite(square) || !Number.isFinite(product) || square === 0) return null;
  const point: Point = [vx * product / square, vy * product / square];
  return { product, length: product / Math.sqrt(square), point };
}

export function simulate(p: number, n: number, seed: number) {
  if (!Number.isFinite(p) || p < 0 || p > 1 || !Number.isInteger(n) || n < 1 || n > 10000 || !Number.isInteger(seed)) return null;
  let state = seed >>> 0;
  const counts = [0, 0, 0];
  const flip = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Number(state / 2 ** 32 < p);
  };
  for (let i = 0; i < n; i++) counts[flip() + flip()]++;
  return { observed: counts.map(count => count / n), expected: [(1 - p) ** 2, 2 * p * (1 - p), p ** 2] };
}

export const experiments: Readonly<Record<string, Model>> = {
  algebra: {
    title: '数轴上的距离与分式空点',
    hint: '橙点是 A，绿点是 B。蓝线画的是约分后的 y = x + A，空心点保留原分式分母为零的位置。',
    controls: [control('A', -4, 4, 2), control('B', -4, 4, -1)],
    evaluate: ([a, b]) => ({
      bounds: [-7, 7, -8, 8], xLabel: '数轴 x', yLabel: '分式值',
      summary: `两点距离 |A − B| = ${format(Math.abs(a - b))}。原式 (x² − A²)/(x − A) 在 x = ${a} 无定义。`,
      marks: [sample(x => x + a, -7, a - 0.06), sample(x => x + a, a + 0.06, 7),
        dot([a, 2 * a], 'blue', true), path([[a, 0], [b, 0]], 'muted'),
        dot([a, 0], 'orange'), dot([b, 0], 'green'), label([a, 0.8], a === b ? 'A、B' : 'A', 'orange'),
        ...(a === b ? [] : [label([b, 0.8], 'B', 'green')])],
    }),
  },
  sets: {
    title: '韦恩图与集合计数',
    hint: '圆上的元素个数用数字标注，区域大小是示意。调大共有元素，观察并集总数减少。',
    controls: [control('A 的元素数', 0, 10, 7), control('B 的元素数', 0, 10, 6), control('请求共有数', 0, 10, 3)],
    evaluate: ([a, b, requested]) => {
      const intersection = Math.min(a, b, requested);
      const bounds = [-5, 5, -3.1, 3.1] as const;
      const gap = intersection === 0 ? 2.05 : 1.12;
      const leftOnly = a - intersection;
      const rightOnly = b - intersection;
      const nested = intersection > 0 && (leftOnly === 0 || rightOnly === 0);
      const outside = leftOnly === 0 ? rightOnly : leftOnly;
      const marks = nested
        ? [circle(origin, 2, leftOnly === 0 ? 'orange' : 'blue'), circle(origin, outside === 0 ? 2 : 1, leftOnly === 0 ? 'blue' : 'orange'),
          label([0, 2.45], outside === 0 ? 'A、B 重合' : leftOnly === 0 ? 'A 包含于 B' : 'B 包含于 A'),
          label(origin, String(intersection), 'green'), ...(outside > 0 ? [label([1.55, 0], String(outside))] : [])]
        : [circle([-gap, 0], 1.85, 'blue'), circle([gap, 0], 1.85, 'orange'),
          label([-gap, 2.25], '集合 A', 'blue'), label([gap, 2.25], '集合 B', 'orange'),
          label([-gap - 0.56, 0], String(leftOnly)), label([gap + 0.56, 0], String(rightOnly)),
          ...(intersection > 0 ? [label(origin, String(intersection), 'green')] : [])];
      return {
        bounds, equalScale: true,
        summary: `交集 ${intersection}，并集 ${a + b - intersection}。以 20 个元素为全集，并集的补集有 ${20 - a - b + intersection} 个元素。${requested > intersection ? '共有数已按较小集合的大小限制。' : ''}`,
        marks,
      };
    },
  },
  inequality: {
    title: '二次不等式的符号区间',
    hint: '绿段表示乘积为正，橙段表示乘积为负。空心点是零点，严格不等式的解集不包含它们。',
    controls: [control('根 r₁', -6, 6, -2), control('根 r₂', -6, 6, 3), control('首项系数 a', -3, 3, 1)],
    evaluate: ([r1, r2, a]) => {
      const [left, right] = [Math.min(r1, r2), Math.max(r1, r2)];
      const marks = a === 0 ? [path([[-8, 0], [8, 0]])] :
        [[-8, left], [left, right], [right, 8]].filter(([start, end]) => start < end)
          .map(([start, end]) => path([[start, 0], [end, 0]], a * ((start + end) / 2 - left) * ((start + end) / 2 - right) > 0 ? 'green' : 'orange'));
      if (a !== 0) marks.push(dot([left, 0], 'blue', true), ...ticks(left === right ? [left] : [left, right]));
      if (a !== 0 && left !== right) marks.push(dot([right, 0], 'blue', true));
      const outside = `(−∞, ${left}) ∪ (${right}, +∞)`;
      const positive = a === 0 ? '∅' : a > 0 ? outside : left === right ? '∅' : `(${left}, ${right})`;
      return { summary: `严格大于 0 的解集为 ${positive}。${a === 0 ? 'a = 0，此时表达式恒为零。' : left === right ? '两根重合，经过它时符号不改变。' : ''}`,
        bounds: [-8, 8, -1, 1], xLabel: '数轴 x', marks };
    },
  },
  functions: {
    title: '移动抛物线和顶点',
    hint: '改变 b、c 或开口 a。比较顶点在变化前后的位置，a = 0 时观察图像退化。',
    controls: [control('二次项 a', -3, 3, 1), control('一次项 b', -5, 5, -2), control('常数 c', -5, 5, -1)],
    evaluate: ([a, b, c]) => {
      const v = vertex(a, b, c);
      return {
        bounds: [-7, 7, -12, 12], xLabel: '自变量 x', yLabel: '函数值 y',
        summary: v ? `顶点 ${coords(v)}。对称轴 x = ${format(v[0])}，${a > 0 ? '开口向上，顶点给出最小值' : '开口向下，顶点给出最大值'}。` : `a = 0，图像退化为 y = ${b}x + (${c})。`,
        marks: [sample(x => quadratic(a, b, c, x), -7, 7), ...(v ? [path([[v[0], -12], [v[0], 12]], 'muted', true), dot(v, 'orange')] : [])],
      };
    },
  },
  exponents: {
    title: '指数与对数的镜像',
    hint: '蓝线为指数，橙线为对数，绿线为幂函数在 x > 0 的部分。虚线 y = x 是指数和对数的对称轴。',
    controls: [control('底数 a', 0.25, 4, 2, 0.25), control('幂指数 p', -2, 3, 2), control('考察点 t', 0.5, 3, 1, 0.5)],
    evaluate: ([a, p, t]) => ({
      bounds: [-5, 5, -5, 5], equalScale: true, xLabel: '自变量 x', yLabel: '函数值 y',
      summary: a === 1 ? `a = 1 时指数表达式恒为 1，没有互逆的对数函数。tᵖ = ${format(t ** p)}。` :
        `aᵗ = ${format(a ** t)}，logₐ(aᵗ) = ${format(t)}；tᵖ = ${format(t ** p)}。指数与对数都${a > 1 ? '递增' : '递减'}。`,
      marks: [path([[-5, -5], [5, 5]], 'muted', true), sample(x => a ** x, -5, 5),
        sample(x => x ** p, 0.015, 5, 'green'), dot([t, t ** p], 'green'), dot([t, a ** t]),
        ...(a === 1 ? [] : [sample(x => Math.log(x) / Math.log(a), 0.015, 5, 'orange'), dot([a ** t, t], 'orange')])],
    }),
  },
  trig: {
    title: '单位圆与正弦图像',
    hint: '左图横投影是余弦，纵投影是正弦。右图横轴用弧度，标记同一角度的正弦值。',
    controls: [control('角 θ（度）', -360, 360, 60, 5)],
    evaluate: ([theta]) => {
      const angle = theta * degree;
      const point: Point = [Math.cos(angle), Math.sin(angle)];
      return {
        bounds: [-9, 9, -2.25, 2.25], equalScale: true, summary: `θ ≈ ${format(angle)} rad，sin θ ≈ ${format(point[1])}，cos θ ≈ ${format(point[0])}。`,
        marks: [circle([-6.1, 0], 1.35, 'muted'), path([[-7.7, 0], [-4.5, 0]], 'muted'),
          path([[-6.1, -1.55], [-6.1, 1.55]], 'muted'), path([[-6.1, 0], [-6.1 + 1.35 * point[0], 1.35 * point[1]]], 'orange'),
          dot([-6.1 + 1.35 * point[0], 1.35 * point[1]], 'orange'), label([-6.1, 1.94], '单位圆'),
          path([[-3.25, 0], [8.5, 0]], 'muted'), sample(x => Math.sin((x - 2.6) / 0.88), -3, 8.2),
          dot([2.6 + 0.88 * angle, point[1]]), label([2.6, 1.94], '正弦图像'), label([2.6, -1.55], '0'), label([2.6 + 0.88 * Math.PI, -1.55], 'π')],
      };
    },
  },
  triangles: {
    title: '两边夹角与第三边',
    hint: '改变夹角，观察第三边和面积。接近 0° 或 180° 时，三角形逐渐变扁。',
    controls: [control('边 a', 1, 7, 4), control('边 b', 1, 7, 5), control('夹角 C（度）', 5, 175, 65, 5)],
    evaluate: ([a, b, theta]) => {
      const angle = theta * degree;
      const top: Point = [a * Math.cos(angle), a * Math.sin(angle)];
      const c = Math.hypot(b - top[0], top[1]);
      const area = b * top[1] / 2;
      return {
        bounds: [-8, 8, -1.3, 8.3], equalScale: true, summary: `第三边 c ≈ ${format(c)}，面积 S ≈ ${format(area)}。`,
        marks: [path([origin, [b, 0], top, origin]), path([top, [top[0], 0]], 'muted', true), arc(t => [0.65 * Math.cos(t), 0.65 * Math.sin(t)], 0, angle, 'orange'),
          label([0, -0.65], 'C'), label([b, -0.65], 'A'), label([top[0], top[1] + 0.6], 'B'), dot(top, 'orange')],
      };
    },
  },
  vectors: {
    title: '平行四边形与向量投影',
    hint: '蓝 u、橙 v、绿 u + v。虚线连到 u 在 v 所在直线上的投影点。',
    controls: [control('u 的横分量', -4, 4, 3), control('u 的纵分量', -4, 4, 2), control('v 的横分量', -4, 4, 2), control('v 的纵分量', -4, 4, -1)],
    evaluate: ([ux, uy, vx, vy]) => {
      const u: Point = [ux, uy];
      const v: Point = [vx, vy];
      const sum: Point = [ux + vx, uy + vy];
      const result = project(ux, uy, vx, vy);
      return {
        bounds: [-9, 9, -9, 9], equalScale: true, xLabel: '横分量', yLabel: '纵分量',
        summary: `u + v = ${coords(sum)}，u − v = ${coords([ux - vx, uy - vy])}，u·v = ${format(ux * vx + uy * vy)}。${result ? `标量投影 ≈ ${format(result.length)}。` : 'v 是零向量，无法定义投影方向。'}`,
        marks: [...arrow(origin, sum, 'green'), path([u, sum, v], 'muted', true),
          ...arrow(origin, u, 'blue'), ...arrow(origin, v, 'orange'), ...(result ? [path([u, result.point], 'orange', true), dot(result.point, 'orange')] : [])],
      };
    },
  },
  complex: {
    title: '复平面上的复数与共轭',
    hint: '蓝点是 z，橙点是共轭，绿点是 z·(1 + i)。观察转动和放大如何同时发生。',
    controls: [control('实部 a', -4, 4, 2), control('虚部 b', -4, 4, 1)],
    evaluate: ([a, b]) => ({
      bounds: [-9, 9, -9, 9], equalScale: true, xLabel: '实轴', yLabel: '虚轴',
      summary: `z 的坐标 ${coords([a, b])}，共轭 ${coords([a, -b])}，模 ≈ ${format(Math.hypot(a, b))}，乘积坐标 ${coords([a - b, a + b])}。`,
      marks: [...arrow(origin, [a, b], 'blue'), ...arrow(origin, [a, -b], 'orange'), ...arrow(origin, [a - b, a + b], 'green'),
        path([[a, b], [a, -b]], 'muted', true)],
    }),
  },
  sequences: {
    title: '等差与等比数列的离散图像',
    hint: '蓝点为等差项，橙点为等比项。只在正整数项号处绘点；公比取负时观察符号交替。',
    controls: [control('公共首项', -4, 4, 2), control('公差 d', -3, 3, 1), control('公比 q', -2, 2, 1.5, 0.5), control('项数 n', 1, 8, 5)],
    evaluate: ([first, d, q, n]) => {
      const indices = Array.from({ length: n }, (_, i) => i + 1);
      const arithmetic = indices.map(i => first + (i - 1) * d);
      const geometric = q === 0 || first === 0 ? [] : indices.map(i => first * q ** (i - 1));
      const extent = Math.max(3, ...arithmetic.map(Math.abs), ...geometric.map(Math.abs));
      const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
      return {
        bounds: [-0.35, 9, -1.18 * extent, 1.23 * extent], xLabel: '项号 n', yLabel: '数列项',
        summary: `等差第 n 项为 ${format(arithmetic[n - 1])}，前 n 项和为 ${format(sum(arithmetic))}。${geometric.length ? `等比第 n 项为 ${format(geometric[n - 1])}，前 n 项和为 ${format(sum(geometric))}。` : '首项或公比为零，按本章定义不绘制等比数列。'}`,
        marks: [...arithmetic.map((y, i) => dot([i + 1, y])), ...geometric.map((y, i) => dot([i + 1, y], 'orange', true)),
          ...indices.map(i => label([i, -extent * 0.16], String(i)))],
      };
    },
  },
  solid: {
    title: '旋转长方体线框',
    hint: '拖动方位角观察投影。蓝边属于长方体，橙线为体对角线。俯视角固定，线框中远侧边也可见。',
    controls: [control('长', 1, 6, 5), control('宽', 1, 6, 3), control('高', 1, 6, 3), control('方位角（度）', 0, 360, 35, 5)],
    evaluate: ([length, width, height, theta]) => {
      const angle = theta * degree;
      const points: Point[] = Array.from({ length: 8 }, (_, i) => {
        const x = ((i & 1) - 0.5) * length;
        const y = (((i >> 1) & 1) - 0.5) * width;
        const z = (((i >> 2) & 1) - 0.5) * height;
        return [Math.cos(angle) * x - Math.sin(angle) * y, z * 0.88 + (Math.sin(angle) * x + Math.cos(angle) * y) * 0.46];
      });
      const edges = points.flatMap((point, i) => [1, 2, 4].filter(bit => (i & bit) === 0).map(bit => path([point, points[i | bit]])));
      return {
        bounds: [-6, 6, -5.5, 5.5], equalScale: true,
        summary: `长方体体积为 ${length * width * height}，体对角线长 ≈ ${format(Math.hypot(length, width, height))}。`,
        marks: [...edges, path([points[0], points[7]], 'orange'), label(points[0], 'A', 'orange'), label(points[7], 'G', 'orange')],
      };
    },
  },
  conics: {
    title: '圆锥曲线与直线交点',
    hint: '选择 1 圆、2 椭圆、3 双曲线、4 抛物线。移动 y = kx + b，查看消元后的实交点。',
    controls: [control('曲线编号', 1, 4, 2), control('直线斜率 k', -2, 2, 0.5, 0.25), control('直线截距 b', -6, 6, 1)],
    evaluate: ([type, k, b]) => {
      const xExtent = 8;
      const by = type === 2 ? 2 : 3;
      const inverseSquare = 1 / (by * by);
      const sign = type === 3 ? -1 : 1;
      const points = type === 4 ? realRoots(k * k, 2 * k * b - 4, b * b) :
        realRoots(1 / 9 + sign * k * k * inverseSquare, sign * 2 * k * b * inverseSquare, sign * b * b * inverseSquare - 1);
      const names = ['圆', '椭圆', '双曲线', '抛物线'];
      const curve = type === 3 ? [-1, 1].map(direction =>
        arc(t => [direction * 3 * Math.cosh(t), 3 * Math.sinh(t)], -1.85, 1.85)) :
        type === 4 ? [arc(y => [y * y / 4, y], -8, 8)] :
          [arc(t => [3 * Math.cos(t), by * Math.sin(t)])];
      return {
        bounds: [-xExtent, xExtent, -7, 7], equalScale: true, xLabel: '横坐标 x', yLabel: '纵坐标 y',
        summary: `${names[type - 1]}与直线有 ${points.length} 个实交点${points.length ? `：${points.map(x => coords([x, k * x + b])).join('、')}（近似，视窗外只列坐标）` : ''}。`,
        marks: [...curve, sample(x => k * x + b, -xExtent, xExtent, 'orange'), ...points.map(x => dot([x, k * x + b], 'green'))],
      };
    },
  },
  derivatives: {
    title: '移动切点，比较切线与割线',
    hint: '蓝线 f(x) = x³ − 3x，橙线为切线，绿虚线为割线。把 Δx 缩小，观察两条线趋近。',
    controls: [control('切点 x₀', -2, 2, 1, 0.25), control('间隔 Δx', -1, 1, 0.5, 0.125)],
    evaluate: ([x0, delta]) => {
      const f = (x: number) => x ** 3 - 3 * x;
      const y = f(x0);
      const derivative = 3 * x0 * x0 - 3;
      const secant = delta === 0 ? null : (f(x0 + delta) - y) / delta;
      return {
        bounds: [-3.5, 3.5, -7, 7], xLabel: '自变量 x', yLabel: '函数值 y',
        summary: `切点 ${coords([x0, y])}，导数 ${format(derivative)}。${secant === null ? 'Δx = 0，差商无定义。' : `割线斜率 ≈ ${format(secant)}。`}`,
        marks: [sample(f, -3.5, 3.5), sample(x => y + derivative * (x - x0), -3.5, 3.5, 'orange'), dot([x0, y], 'orange'),
          ...(secant === null ? [] : [path([[-3.5, y + secant * (-3.5 - x0)], [3.5, y + secant * (3.5 - x0)]], 'green', true), dot([x0 + delta, f(x0 + delta)], 'green')])],
      };
    },
  },
  probability: {
    title: '重复两次试验的分布模拟',
    hint: '蓝柱是模拟频率，橙柱是理论概率。调整种子会得到另一组可复现的试验。',
    controls: [control('单次成功概率', 0, 1, 0.5, 0.05), control('试验组数', 10, 500, 100, 10), control('随机种子', 1, 50, 7)],
    evaluate: ([p, n, seed]) => {
      const result = simulate(p, n, seed);
      if (!result) return { summary: '概率应在 0 到 1 之间，试验组数及随机种子必须为整数。', marks: [] };
      const { observed, expected } = result;
      const values = (list: number[]) => list.map(f => `${format(f * 100)}%`).join('、');
      return {
        bounds: [-0.65, 2.65, -0.17, 1.13], xLabel: '成功次数', yLabel: '概率 / 频率',
        summary: `从 0 到 2 次成功，模拟频率为 ${values(observed)}；理论概率为 ${values(expected)}。`,
        marks: [...observed.map((y, i): Mark => ({ kind: 'bar', at: [i - 0.14, y], width: 0.23, tone: 'blue' })),
          ...expected.map((y, i): Mark => ({ kind: 'bar', at: [i + 0.14, y], width: 0.23, tone: 'orange' })),
          ...[0, 1, 2].map(i => label([i, -0.105], String(i)))],
      };
    },
  },
};

export function evaluateExperiment(id: string, values: readonly number[]): Scene {
  const model = experiments[id];
  if (!model || !Array.isArray(values) || values.length !== model.controls.length || values.some((v, i) =>
    !Number.isFinite(v) || v < model.controls[i].min || v > model.controls[i].max)) {
    return { summary: '参数超出实验范围。请重置后重试。', marks: [] };
  }
  return model.evaluate(values);
}

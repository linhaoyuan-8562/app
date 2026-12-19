export const groups = ['代数与函数', '三角与向量', '几何与微积分', '概率与统计'] as const;

export type Difficulty = '基础' | '综合';

export interface Question {
  id: string;
  title: string;
  difficulty: Difficulty;
  options?: readonly string[];
  answer: number;
  steps: readonly string[];
}

export interface Course {
  id: string;
  group: number;
  title: string;
  summary: string;
  prerequisites: readonly string[];
  concepts: readonly { title: string; explanation: string; formula: string; condition: string }[];
  example: { title: string; steps: readonly string[] };
  mistakes: readonly string[];
  questions: readonly Question[];
}

function concept(title: string, explanation: string, formula: string, condition: string) {
  return { title, explanation, formula, condition };
}

function choice(id: string, title: string, options: string[], answer: number, ...steps: string[]): Question {
  return { id, title, options, answer, difficulty: '基础', steps };
}

function numeric(id: string, title: string, answer: number, ...steps: string[]): Question {
  return { id, title, answer, difficulty: '综合', steps };
}

export const courses: readonly Course[] = [
  {
    id: 'algebra', group: 0, title: '基础运算', summary: '从数轴、整式到分式根式，掌握等价变形的边界。',
    prerequisites: [],
    concepts: [
      concept('数轴与距离', '把数放在同一把尺上，两个刻度相减后取绝对值，就是它们之间的距离。', 'AB = |xₐ − xᵦ|', '数轴上向右为正，距离总是非负。'),
      concept('整式与分式', '先把分子拆成乘积，再约去共有的因式。原式不能代入的数，约分后也不能代入。', '(x² − a²)/(x − a) = x + a', 'x ≠ a。分母非零才有意义。'),
      concept('根式与等价变换', '平方会丢失符号信息。开平方取的是非负平方根，所以结果要用绝对值保留正确符号。', '√(x²) = |x|', '实数范围内，偶次根号下非负。等式平方后须核查符号条件。'),
    ],
    example: { title: '化简 (x² − 9)/(x − 3)，并求 x = −1 时的值。', steps: ['分母要求 x ≠ 3。', '把分子分解成 (x − 3)(x + 3)。', '在定义域内约去 x − 3，得到 x + 3。', '代入 −1 得 2，仍不能代入 3。'] },
    mistakes: ['分子是加法时不能直接在加号两边约项。', '√(x²) 在 x < 0 时等于 −x。'],
    questions: [
      choice('algebra-domain', '把 (x² − 4)/(x − 2) 化成 x + 2 后，定义域是什么？', ['全体实数', '除 2 外的全体实数', '仅正数', '除 −2 外的全体实数'], 1, '原分母 x − 2 必须非零。', '约分在这个条件下进行，因此仍排除 2。'),
      numeric('algebra-distance', '数轴上 A = −4、B = 2。AB + √((A + B)²) 等于多少？', 8, 'AB = |−4 − 2| = 6。', 'A + B = −2，平方根为 |−2| = 2。', '相加得 8。'),
    ],
  },
  {
    id: 'sets', group: 0, title: '集合与逻辑', summary: '看懂交、并、补，以及条件的推导方向。',
    prerequisites: ['algebra'],
    concepts: [
      concept('交集、并集、补集', '拿两张名单比较，同时出现的人在交集，至少出现一次的人在并集。补集要先说清楚全集。', 'A ∩ B：同时属于 A、B；A ∪ B：至少属于一个；Aᶜ = U ∖ A', '求补集必须指定全集 U。重复的元素只数一次。'),
      concept('充分与必要', '如果有 p 就能保证 q，p 对 q 充分。反过来，若没有 p 就无法有 q，p 对 q 必要。', 'p ⇒ q：p 是 q 的充分条件，q 是 p 的必要条件', '双向推导才是充要条件，单向结论不能倒用。'),
    ],
    example: { title: '判断“x > 2”对“x² > 4”是什么条件。', steps: ['x > 2 时，x 为正且平方后 x² > 4。', '反向取 x = −3，符合 x² > 4，却不符合 x > 2。', '所以 x > 2 是充分不必要条件。'] },
    mistakes: ['“至少一个”包括两个都满足。', '判断必要性时，验证 q ⇒ p。'],
    questions: [
      choice('sets-condition', '对于实数 x，“x = 1”是“x² = 1”的什么条件？', ['必要不充分', '充分不必要', '充要', '既不充分也不必要'], 1, 'x = 1 可以推出 x² = 1。', 'x = −1 是反向推导的反例。'),
      numeric('sets-union', 'A 有 7 个元素，B 有 6 个元素，交集有 3 个。并集有几个元素？', 10, '直接相加得到 13。', '交集的 3 个元素被重复计算一次。', '并集元素个数为 13 − 3 = 10。'),
    ],
  },
  {
    id: 'inequality', group: 0, title: '不等式', summary: '用根和开口判断符号，在数轴上写出解集。',
    prerequisites: ['algebra', 'sets'],
    concepts: [
      concept('一元二次不等式', '把式子从根处分段，逐段看乘积正负。两个不同根之间，两个一次因式符号相反。', 'a(x − r₁)(x − r₂)，r₁ < r₂', 'a > 0 时，两根外正、两根间负。a < 0 时反过来。重根两边同号。'),
      concept('基本不等式', '总和固定时，两个非负数相等会把它们的乘积推到最大。', '(u + v)/2 ≥ √(uv)', 'u、v ≥ 0，且仅当 u = v 时取等号。'),
    ],
    example: { title: '解 x² − 5x + 6 ≤ 0。', steps: ['分解为 (x − 2)(x − 3) ≤ 0。', '在 2 和 3 之间，第一个因式正、第二个负。', '在外侧乘积为正，端点处为零，得到 [2, 3]。'] },
    mistakes: ['乘除负数要反向。', '严格不等式排除零点。'],
    questions: [
      choice('ineq-sign', '解 (x + 1)(x − 2) > 0。', ['(−1, 2)', '[−1, 2]', '(−∞, −1) ∪ (2, +∞)', '全体实数'], 2, '零点是 −1 和 2。', '两根外同号，乘积为正。', '严格大于要求排除两端。'),
      numeric('ineq-amgm', 'x > 0 时，x + 9/x 的最小值是多少？', 6, '两项都为正，乘积固定为 9。', '基本不等式给出 x + 9/x ≥ 2√9 = 6。', 'x = 3 时两项相等，确实取到。'),
    ],
  },
  {
    id: 'functions', group: 0, title: '函数', summary: '读懂输入输出、图像平移、奇偶性与换元。',
    prerequisites: ['inequality'],
    concepts: [
      concept('定义域与值域', '定义域是可以放进函数的输入，值域是实际能从函数中取到的输出。', '值域 = {f(x) | x ∈ D}', '换元 t = g(x) 后，必须把 x 的限制转换成 t 的范围。'),
      concept('单调性与奇偶性', '沿横轴从左向右看输出的变化，判断单调。再看图像是否关于 y 轴或原点对称。', '偶函数 f(−x) = f(x)；奇函数 f(−x) = −f(x)', '判断奇偶前，定义域须关于 0 对称。单调性要写明区间。'),
      concept('图像变换', '把输出升高是外部加数。要让原来 x = 0 的特征移到 x = h，需要让平移后的内部自变量在 h 处等于零。', 'g(x) = f(x − h) + k', 'h > 0 右移，k > 0 上移。定义域也作相应平移。'),
    ],
    example: { title: '求 y = (x − 2)² + 1 在 x ≥ 3 时的值域。', steps: ['令 t = x − 2，由 x ≥ 3 得 t ≥ 1。', '在 [1, +∞) 上，t² 递增，最小值为 1。', '再加 1，值域是 [2, +∞)。'] },
    mistakes: ['平移方向要看内部自变量在何处变为零。', '限制定义域后，原来的最小值可能取不到。'],
    questions: [
      choice('function-parity', 'f(x) = x² + 1 在全体实数上是什么函数？', ['奇函数', '偶函数', '既奇又偶', '无法判断'], 1, '定义域关于 0 对称。', 'f(−x) = (−x)² + 1 = f(x)，是偶函数。'),
      numeric('function-range', 'y = (x + 1)² − 3，在 x ≥ 1 时的最小值是多少？', 1, '换元 t = x + 1，得到 t ≥ 2。', 't² 在 t ≥ 2 时最小值为 4。', '减去 3 得 1。'),
    ],
  },
  {
    id: 'exponents', group: 0, title: '指数对数幂函数', summary: '比较底数的作用，理解指数和对数如何互逆。',
    prerequisites: ['functions'],
    concepts: [
      concept('指数与对数互逆', '指数问“乘方后得到多少”，对数反问“要用多少次方”。图像交换横纵坐标。', 'aᵗ = x ⇔ logₐ x = t', 'a > 0、a ≠ 1；指数定义域为 ℝ，对数真数 x > 0。'),
      concept('底数与单调性', '当底数大于 1，指数越高输出越大；乘的是 0 到 1 之间的数，情况恰好相反。互逆函数保持相同的增减方向。', 'a > 1 时两者递增；0 < a < 1 时两者递减', 'a = 1 只能产生常数指数表达式，不能作为有效对数的底。'),
      concept('幂函数', '幂函数把变量放在底数位置。指数确定后，再根据根号、分母条件决定定义域。', 'y = xᵖ；例如 x¹ᐟ² = √x、x⁻¹ = 1/x', '√x 要求 x ≥ 0，1/x 要求 x ≠ 0。实数指数统一可在 x > 0 定义。'),
    ],
    example: { title: '求 log₂(x − 1) = 3 的解。', steps: ['真数要求 x > 1。', '改写成 x − 1 = 2³。', '算得 x = 9，符合定义域。'] },
    mistakes: ['logₐ(u + v) 一般不等于 logₐu + logₐv。', '指数曲线过 (0, 1)，对数曲线过 (1, 0)。'],
    questions: [
      choice('exp-order', '函数 y = (1/3)ˣ 在 ℝ 上如何变化？', ['递增', '递减', '恒定', '先增后减'], 1, '底数 1/3 在 0 和 1 之间。', 'x 每增加 1，正的函数值就乘以 1/3，因此递减。'),
      numeric('exp-inverse', '若 log₃(2x − 1) = 2，x 等于多少？', 5, '真数要求 x > 1/2。', '转成 2x − 1 = 3² = 9。', '解得 x = 5，符合限制。'),
    ],
  },
  {
    id: 'trig', group: 1, title: '三角函数', summary: '把单位圆上的角和投影连到周期图像。',
    prerequisites: ['functions'],
    concepts: [
      concept('弧度与单位圆', '单位圆上，逆时针走过的有向弧长就是角的弧度数。终边与圆的交点把角变成两个投影。', 'π rad = 180°；P = (cos θ, sin θ)', '半径为 r 时弧长为 r|θ|，θ 用弧度。'),
      concept('周期与图像', '绕圆一整圈回到原点位，正弦余弦会重复。相同的纵投影可以对应不同的方向。', 'sin(θ + 2π) = sin θ；tan θ = sin θ / cos θ', '正切在 cos θ = 0 处无定义，最小正周期为 π。'),
      concept('恒等变换', '交点到原点的距离是 1，可以用勾股定理互换投影的平方。和角公式可以从两个投影的旋转推导。', 'sin²θ + cos²θ = 1；sin(α + β) = sin α cos β + cos α sin β', '由平方求原值时，要用象限确定符号。'),
    ],
    example: { title: '已知 θ 在第二象限，sin θ = 3/5，求 cos θ。', steps: ['由平方和为 1 得 cos²θ = 1 − 9/25 = 16/25。', '第二象限的横坐标为负。', '所以 cos θ = −4/5。'] },
    mistakes: ['π/2 是弧度量，不能当作 π/2 度。', '在第二象限 cos 为负、sin 为正。'],
    questions: [
      choice('trig-angle', '210° 等于多少弧度？', ['π/6', '5π/6', '7π/6', '4π/3'], 2, '角度乘以 π/180。', '210π/180 = 7π/6。'),
      numeric('trig-identity', '若 θ 在第四象限且 sin θ = −3/5，cos θ 等于多少？', 0.8, 'cos²θ = 1 − 9/25 = 16/25。', '第四象限 cos θ > 0，所以 cos θ = 4/5。'),
    ],
  },
  {
    id: 'triangles', group: 1, title: '解三角形', summary: '从两边夹角算第三边，用正弦定理和面积公式核对。',
    prerequisites: ['trig'],
    concepts: [
      concept('正弦定理', '每条边与其对角正弦之比相同，这个比值等于外接圆的直径。', 'a/sin A = b/sin B = c/sin C = 2R', 'a 对 A，b 对 B。已知两边和非夹角时，可能有两组解，须逐一检查角和。'),
      concept('余弦定理与面积', '夹角变化时，两条边长度虽然固定，对边仍会改变。夹角为直角时回到勾股定理。', 'c² = a² + b² − 2ab cos C；S = ½ab sin C', 'a、b > 0，夹角 C 满足 0 < C < π。'),
    ],
    example: { title: '两边长 3、4，夹角 60°，求第三边与面积。', steps: ['cos 60° = 1/2。', 'c² = 9 + 16 − 24 × 1/2 = 13，得到 c = √13。', 'sin 60° = √3/2，面积为 ½ × 3 × 4 × √3/2 = 3√3。'] },
    mistakes: ['面积中的角必须是两条所用边的夹角。', '由正弦值求角时，锐角与其补角的正弦值相同。'],
    questions: [
      choice('triangle-third', '两边长 5 和 12，夹角是 90°，第三边长多少？', ['7', '13', '17', '√17'], 1, 'cos 90° = 0。', '第三边平方为 25 + 144 = 169，边长为 13。'),
      numeric('triangle-sine', '若 A = 30°，B = 90°，且 a = 4，则 b 等于多少？', 8, 'a/sin A = 4/(1/2) = 8。', 'b = 8 sin 90° = 8。'),
    ],
  },
  {
    id: 'vectors', group: 1, title: '平面向量', summary: '移动箭头，观察加减、数量积和投影。',
    prerequisites: ['trig'],
    concepts: [
      concept('向量加减', '向量同时有长度和方向。把第二个箭头的尾端平移到第一个的顶端，首尾连线就是和。', '(u₁, u₂) ± (v₁, v₂) = (u₁ ± v₁, u₂ ± v₂)', '分量必须在同一个坐标系中表示。'),
      concept('数量积与投影', '沿某个方向观察另一个箭头，留下的有向长度就是标量投影。', 'u·v = u₁v₁ + u₂v₂；u 在 v 方向的标量投影 = (u·v)/|v|', '投影要求 v ≠ 0。两非零向量的数量积为零，当且仅当它们垂直。'),
    ],
    example: { title: 'u = (3, 4)、v = (2, 0)。求 u + v 和 u 在 v 方向的标量投影。', steps: ['横纵分量分别相加，u + v = (5, 4)。', '数量积为 3 × 2 + 4 × 0 = 6。', '|v| = 2，投影为 6/2 = 3。'] },
    mistakes: ['数量积返回一个数。', '标量投影可以为负，投影方向上的单位向量不能由零向量得到。'],
    questions: [
      choice('vector-sum', '向量 (−1, 3) 与 (4, −2) 的和是？', ['(3, 1)', '(−5, 5)', '(−4, −6)', '(5, −1)'], 0, '横坐标 −1 + 4 = 3。', '纵坐标 3 − 2 = 1。'),
      numeric('vector-projection', 'u = (−6, 2) 在 v = (3, 0) 方向的标量投影是多少？', -6, 'u·v = −6 × 3 + 2 × 0 = −18。', '|v| = 3，因此投影为 −18/3 = −6。'),
    ],
  },
  {
    id: 'complex', group: 1, title: '复数', summary: '把复数看成复平面上的点，用实部和虚部计算。',
    prerequisites: ['algebra'],
    concepts: [
      concept('复平面与模', '一个复数用一对实数表示。横轴是实部，纵轴是虚部。到原点的距离叫模。', 'z = a + bi；i² = −1；|z| = √(a² + b²)', 'a、b 都是实数，虚部是 b。'),
      concept('运算与共轭', '加减按实部虚部分别算，乘法展开后把 i² 换成 −1。共轭把点反射到实轴另一侧。', '(a + bi)(c + di) = (ac − bd) + (ad + bc)i；z·z̄ = |z|²', '复数除法要求除数非零，可同乘除数的共轭化去分母虚部。'),
    ],
    example: { title: '将 (1 + i)/(1 − i) 写成 a + bi。', steps: ['除数非零，分子分母同乘 1 + i。', '分母是 1² + 1² = 2。', '分子是 1 + 2i + i² = 2i，因此结果是 i。'] },
    mistakes: ['i² = −1，不能把 i 当普通未知实数。', '模是非负实数。'],
    questions: [
      choice('complex-product', '(2 + i)(2 − i) 是多少？', ['3', '5', '4 + i', '4 − i'], 1, '交叉项相消，乘积为 4 − i²。', '代入 i² = −1，得到 5。'),
      numeric('complex-mod', '复数 (1 + 2i) − (4 + 6i) 的模是多少？', 5, '实部为 −3，虚部为 −4。', '模为 √(9 + 16) = 5。'),
    ],
  },
  {
    id: 'sequences', group: 0, title: '数列', summary: '比较等差、等比的通项与前 n 项和。',
    prerequisites: ['functions', 'exponents'],
    concepts: [
      concept('等差数列', '每一步加同一个数。把前 n 项正反配对，每一对的和相同。', 'aₙ = a₁ + (n − 1)d；Sₙ = n(a₁ + aₙ)/2', 'n 是正整数，首项到第 n 项一共加了 n − 1 次公差。'),
      concept('等比数列', '每一步乘同一个数。把求和式乘公比后错开一位相减，只留下首尾。', 'aₙ = a₁qⁿ⁻¹；Sₙ = a₁(1 − qⁿ)/(1 − q)；q = 1 时 Sₙ = na₁', '高中定义要求首项和公比非零。q 可以为负，q = 1 单独处理。'),
    ],
    example: { title: '等比数列首项为 2，公比为 −2，求前 4 项和。', steps: ['依次乘 −2 得 2、−4、8、−16。', '相加为 2 − 4 + 8 − 16 = −10。', '公式核对：2(1 − 16)/(1 + 2) = −10。'] },
    mistakes: ['数列图像是正整数位置的离散点。', 'q = 1 时不要使用含 1 − q 的分式。'],
    questions: [
      choice('sequence-term', '等差数列 a₁ = 4，d = −2，第 5 项是多少？', ['−6', '−4', '2', '12'], 1, '第 5 项从首项起加 4 次公差。', '4 + 4 × (−2) = −4。'),
      numeric('sequence-sum', '等比数列 a₁ = 3，q = 2，前 4 项和是多少？', 45, '逐项得到 3、6、12、24。', '相加得 45，也等于 3(1 − 2⁴)/(1 − 2)。'),
    ],
  },
  {
    id: 'solid', group: 2, title: '立体几何', summary: '旋转长方体，观察空间点、线、面与法向量。',
    prerequisites: ['vectors'],
    concepts: [
      concept('点、线、面', '空间中两条直线除了平行和相交，还可能不在同一平面上。证明前先明确对象和位置。', '直线垂直于平面内两条相交直线 ⇒ 直线垂直于该平面', '“相交”不能省去。证明线面平行时，需确认该线在平面外。'),
      concept('空间向量', '把方向拆成三维分量。平面上的所有方向都与法向量垂直。', 'u·v = u₁v₁ + u₂v₂ + u₃v₃；u·n = 0 表示 u 方向平行于法向量 n 的垂直平面', '方向与法向量垂直只说明线平行于平面或在平面内，须结合位置区分。'),
      concept('体积', '等截面柱体逐层叠加，横截面积固定。棱锥越靠近顶点，平行截面越小。', 'V柱 = Sh；V锥 = Sh/3', 'S 为底面积，h 是顶点或两底面之间的垂直距离。'),
    ],
    example: { title: '长方体长、宽、高为 3、4、12，求体对角线和体积。', steps: ['底面对角线为 √(3² + 4²) = 5。', '底面对角线与竖直高构成直角三角形。', '体对角线为 √(5² + 12²) = 13，体积为 3 × 4 × 12 = 144。'] },
    mistakes: ['垂直于平面内一条直线，无法证明线面垂直。', '投影视图里看起来相交的线，在空间可能异面。'],
    questions: [
      choice('solid-normal', '平面法向量为 (0, 0, 1)。方向向量 (1, 2, 0) 能说明什么？', ['这条直线必在平面外', '这条直线必垂直于平面', '这条直线平行于平面或在平面内', '这条直线必在平面内'], 2, '两个向量点积为 0，线的方向垂直于法向量。', '还需要直线上一点的位置来区分平行与在平面内。'),
      numeric('solid-volume', '底面为边长 6 的正方形、高为 5 的四棱锥，体积是多少？', 60, '底面积为 6² = 36。', '体积为 36 × 5 / 3 = 60。'),
    ],
  },
  {
    id: 'conics', group: 2, title: '解析几何', summary: '在坐标系中联立方程，观察直线与圆锥曲线的交点。',
    prerequisites: ['functions', 'vectors'],
    concepts: [
      concept('直线和圆', '直线可以用斜率描述，但竖直线没有实数斜率。圆上所有点到圆心的距离相同。', 'Ax + By + C = 0；(x − u)² + (y − v)² = r²', 'A、B 不同时为 0；圆半径 r > 0。'),
      concept('椭圆、双曲线、抛物线', '椭圆上到两焦点的距离和固定，双曲线上距离差的绝对值固定，抛物线上到焦点和准线等距。', 'x²/a² + y²/b² = 1；x²/a² − y²/b² = 1；y² = 2px', '椭圆焦点在 x 轴时 a > b > 0；所列双曲线 a、b > 0；抛物线 p > 0。'),
      concept('求交点', '同一个交点的坐标必须同时符合两个方程。用一个方程消去一个变量，再核查所有实根。', '二次方程 Ax² + Bx + C = 0 的判别式 Δ = B² − 4AC', '必须先检查 A ≠ 0。降为一次式时单独处理，消元后回代排除增根。'),
    ],
    example: { title: '求圆 x² + y² = 25 与直线 y = 3 的交点。', steps: ['把 y = 3 代入圆，得到 x² + 9 = 25。', '解 x² = 16，得 x = 4 或 x = −4。', '所以交点是 (4, 3) 与 (−4, 3)。'] },
    mistakes: ['不要漏掉方程的负根。', '二次项系数为零时不能用二次判别式计根。'],
    questions: [
      choice('conic-shape', 'x²/16 − y²/9 = 1 表示什么？', ['圆', '椭圆', '双曲线', '抛物线'], 2, '两个平方项的系数异号。', '右侧为 1，与横轴作为实轴的双曲线标准式相同。'),
      numeric('conic-intersection', 'y² = 8x 与 y = 4 的交点的横坐标是多少？', 2, '代入 y = 4 得 16 = 8x。', '解得 x = 2，代回两式成立。'),
    ],
  },
  {
    id: 'derivatives', group: 2, title: '导数', summary: '观察切线斜率，按导数的正负划分单调区间。',
    prerequisites: ['functions', 'inequality'],
    concepts: [
      concept('导数与切线', '先看很短一段路的平均变化率。让这段输入间隔趋近零，如果比值趋于同一个有限值，它就是这一点的导数。', 'f′(a) = limₕ→₀ [f(a + h) − f(a)]/h；y − f(a) = f′(a)(x − a)', '差商中 h ≠ 0。切线斜率公式要求该点可导。'),
      concept('导数与单调性', '导数反映局部上升或下降趋势。把临界点和不可导点放到数轴上，再分段判断。', '区间上 f′ > 0 ⇒ 严格递增；f′ < 0 ⇒ 严格递减', '在区间内部可导，并满足所讨论闭端点的连续性。'),
      concept('极值与最值', '从上升变成下降时到达极大，从下降变成上升时到达极小。求闭区间最值还要比较端点。', 'f′ 由正变负 ⇒ 极大；f′ 由负变正 ⇒ 极小', 'f′(a) = 0 单独不保证极值，例 f(x) = x³ 在 0 无极值。'),
    ],
    example: { title: '求 f(x) = x² − 4x 在 x = 1 处的切线。', steps: ['f′(x) = 2x − 4。', '在 x = 1 处，斜率是 −2，点为 (1, −3)。', '切线 y + 3 = −2(x − 1)，即 y = −2x − 1。'] },
    mistakes: ['切点的函数值和切线斜率是两种不同的量。', '闭区间最值候选点包括端点。'],
    questions: [
      choice('derivative-extreme', 'f(x) = x³ 在 x = 0 处是否有极值？', ['有极大值', '有极小值', '无极值', '不可导，无法判断'], 2, 'f′(x) = 3x²，两侧都为正。', '函数通过 0 时仍保持递增，所以没有极值。'),
      numeric('derivative-slope', 'f(x) = x³ − 2x 在 x = 2 处的切线斜率是多少？', 10, 'f′(x) = 3x² − 2。', 'f′(2) = 3 × 4 − 2 = 10。'),
    ],
  },
  {
    id: 'probability', group: 3, title: '概率统计', summary: '用条件缩小样本空间，比较理论分布和模拟频率。',
    prerequisites: ['sets', 'sequences'],
    concepts: [
      concept('古典概型与条件概率', '当每个结果等可能时，把有利结果数除以总数。如果知道 B 已发生，就先把样本空间缩到 B。', 'P(A) = 有利结果数 / 总结果数；P(A|B) = P(A∩B)/P(B)', '第一个公式要求有限等可能。条件概率要求 P(B) > 0。'),
      concept('抽样与分布', '分层抽样先按特征分组，再在组内抽取。分布则描述一个随机变量每个可能取值的概率。', '∑P(X = k) = 1；E(X) = ∑kP(X = k)', '每个概率属于 [0, 1]。两次独立同概率试验的成功次数服从二项分布。'),
      concept('数值模拟', '模拟重复进行同样的随机试验。次数多时，经验频率往往更稳定，仍会有随机波动。', '经验频率 = 事件出现次数 / 总试验次数', '模拟结果用于观察规律。精确概率仍按试验模型计算。'),
    ],
    example: { title: '公平骰子已知点数为偶数，求点数大于 3 的条件概率。', steps: ['偶数样本空间为 {2, 4, 6}。', '大于 3 的有 4 和 6，剩下 2 个结果。', '条件概率为 2/3。'] },
    mistakes: ['不放回抽样时，后一次抽取的概率通常随前一次结果而变。', '随机变量的取值与该取值的概率不能混写。'],
    questions: [
      choice('probability-condition', '公平骰子已知点数至少为 4，恰好为 6 的概率是多少？', ['1/6', '1/2', '1/3', '2/3'], 2, '缩小后的等可能样本空间为 {4, 5, 6}。', '有利结果只有 6，所以概率为 1/3。'),
      numeric('probability-binomial', '抛两次公平硬币，恰好一次正面的概率是多少？', 0.5, '四个等可能结果是正正、正反、反正、反反。', '正反和反正符合条件。', '概率为 2/4 = 1/2。'),
    ],
  },
];

export const courseIndex = new Map(courses.map(course => [course.id, course]));
export const questionIndex = new Map(courses.flatMap(course =>
  course.questions.map(question => [question.id, { question, course }] as const),
));

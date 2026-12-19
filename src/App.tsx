import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { checkAnswer, parseNumeric } from './answers';
import { courseIndex, courses, groups, questionIndex, type Course, type Difficulty, type Question } from './data';
import { Lab } from './Lab';
import { emptyData, parseBackup, readLearningData, recordAttempt, storageKey, type LearningData } from './storage';

type Page = 'home' | 'map' | 'lesson' | 'train' | 'mistakes' | 'settings';
type Update = (transform: (previous: LearningData) => LearningData, replace?: boolean) => boolean;
type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };

const nav = [
  { page: 'home', title: '学习概览', icon: '⌂' },
  { page: 'map', title: '知识地图', icon: '◇' },
  { page: 'train', title: '训练中心', icon: '▤' },
  { page: 'mistakes', title: '错题本', icon: '◔' },
  { page: 'settings', title: '设置与备份', icon: '⚙' },
] as const;

const lessonLink = (id: string) => `#lesson/${id}`;
const trainLink = (id: string, question = '') => question ? `#train/${id}/${question}` : `#train/${id}`;

function getRoute() {
  const [page, id, question] = window.location.hash.slice(1).split('/');
  if (page === 'lesson' && courseIndex.has(id)) return { page, id, question: '' } as const;
  const fallback: Page = nav.some(item => item.page === page) ? page as Page : 'home';
  return { page: fallback, id, question };
}

function useLearning() {
  const [initialized] = useState(() => {
    try {
      return { data: readLearningData(localStorage), warning: '' };
    } catch {
      return { data: emptyData(), warning: '本地记录无法读取。可导入备份或清空记录后重新保存。' };
    }
  });
  const [data, setData] = useState(initialized.data);
  const [warning, setWarning] = useState(initialized.warning);
  const current = useRef(data);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      try {
        current.current = readLearningData(localStorage);
        setData(current.current);
        setWarning('');
      } catch {
        setWarning('另一个窗口写入了无法读取的记录。');
      }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const update: Update = (transform, replace = false) => {
    let next = transform(current.current);
    let persisted = false;
    try {
      if (!replace) {
        const latest = readLearningData(localStorage);
        if (localStorage.getItem(storageKey) !== null) next = transform(latest);
      }
      localStorage.setItem(storageKey, JSON.stringify(next));
      setWarning('');
      persisted = true;
    } catch {
      setWarning('无法保存本地记录。本页的改动可先导出备份，刷新后可能丢失。');
    }
    current.current = next;
    setData(next);
    return persisted;
  };

  return { data, update, warning };
}

function CourseList({ list, data }: { list: readonly Course[]; data: LearningData }) {
  return <ul className="course-list">
    {list.map(course => <li key={course.id}>
      <a className="course-link" href={lessonLink(course.id)}>
        <div><strong>{course.title}</strong><p>{course.summary}</p></div>
        <span aria-hidden="true" className="course-meta">{data.completed.includes(course.id) ? '已完成' : '→'}</span>
      </a>
    </li>)}
  </ul>;
}

function Home({ data }: { data: LearningData }) {
  const last = data.last ? courseIndex.get(data.last) : undefined;
  const favorites = courses.filter(course => data.favorites.includes(course.id));
  const pending = Object.values(data.attempts).filter(entry => entry.wrong > 0 && !entry.mastered).length;
  return <>
    <section className="hero panel">
      <div>
        <h1 tabIndex={-1}>数学实验室</h1>
        <p>从基础运算到概率统计。在图像里观察变化，用原创例题和练习检验理解。</p>
        <div className="actions">
          <a className="button" href={lessonLink(last?.id ?? 'algebra')}>{last ? `继续学习 · ${last.title}` : '开始基础运算'}</a>
          <a className="button secondary" href="#map">查看知识地图</a>
        </div>
      </div>
      <svg className="hero-plot" viewBox="0 0 280 150" aria-hidden="true">
        <path className="hero-grid" d="M20 25h240M20 50h240M20 75h240M20 100h240M20 125h240M45 15v125M95 15v125M145 15v125M195 15v125M245 15v125" />
        <path className="hero-axis" d="M20 100h240m-115-86v125" />
        <path className="hero-line" d="M36 31Q145 172 254 31" />
        <circle cx="145" cy="101.5" r="4" />
      </svg>
    </section>
    <div className="overview">
      <section className="panel">
        <h2>学习进度</h2>
        <div className="stats">
          <div><strong>{data.completed.length}<small> / {courses.length}</small></strong><span>已完成单元</span></div>
          <div><strong>{Object.keys(data.attempts).length}</strong><span>已答题目</span></div>
          <div><strong>{pending}</strong><span>待复习错题</span></div>
        </div>
        <progress value={data.completed.length} max={courses.length} aria-label="已完成单元" />
        <a className="text-link" href="#mistakes">查看错题本 →</a>
      </section>
      <section className="panel">
        <h2>收藏课程</h2>
        {favorites.length ? <CourseList list={favorites} data={data} /> : <p className="empty">在课程页收藏常用的单元，就可以从这里继续学习。</p>}
      </section>
    </div>
  </>;
}

function KnowledgeMap({ data }: { data: LearningData }) {
  return <>
    <div className="page-heading"><h1 tabIndex={-1}>知识地图</h1><p>按专题选课，也可以沿每节课的前置链接回顾基础。</p></div>
    <div className="map-grid">
      {groups.map((group, index) =>
        <section className="panel" key={group}>
          <h2>{group}</h2>
          <ul className="map-list">
            {courses.filter(course => course.group === index).map(course => <li key={course.id}>
              <a href={lessonLink(course.id)}><strong>{course.title}</strong><span>{data.completed.includes(course.id) ? '已完成' : '→'}</span></a>
              {course.prerequisites.length > 0 && <div className="prerequisites">前置{course.prerequisites.map(id =>
                <a key={id} href={lessonLink(id)}>{courseIndex.get(id)?.title}</a>)}</div>}
            </li>)}
          </ul>
        </section>)}
    </div>
  </>;
}

function Steps({ steps }: { steps: readonly string[] }) {
  return <ol className="steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>;
}

function Lesson({ course, data, update }: { course: Course; data: LearningData; update: Update }) {
  const favorite = data.favorites.includes(course.id);
  const completed = data.completed.includes(course.id);
  return <>
    <div className="lesson-heading page-heading">
      <div>
        <a className="text-link" href="#map">知识地图</a>
        <h1 tabIndex={-1}>{course.title}</h1>
        <p>{course.summary}</p>
      </div>
      <button className="secondary" aria-pressed={favorite} onClick={() => update(previous => ({
        ...previous, favorites: previous.favorites.includes(course.id) ? previous.favorites.filter(id => id !== course.id) : [...previous.favorites, course.id],
      }))}>{favorite ? '取消收藏' : '收藏课程'}</button>
    </div>
    {course.prerequisites.length > 0 && <div className="prerequisites course-prerequisites">前置课程{course.prerequisites.map(id =>
      <a key={id} href={lessonLink(id)}>{courseIndex.get(id)?.title}</a>)}</div>}
    <Lab id={course.id} theme={data.theme} />
    <div className="lesson-grid">
      <section className="panel">
        <h2>知识讲解</h2>
        {course.concepts.map((item, index) => <details key={item.title} open={index === 0}>
          <summary>{item.title}</summary>
          <p>{item.explanation}</p>
          <p className="formula">{item.formula}</p>
          <p className="condition">{item.condition}</p>
        </details>)}
      </section>
      <section className="panel">
        <h2>例题与易错点</h2>
        <details open>
          <summary>{course.example.title}</summary>
          <Steps steps={course.example.steps} />
        </details>
        <ul className="mistake-notes">{course.mistakes.map(item => <li key={item}>{item}</li>)}</ul>
      </section>
    </div>
    <div className="actions lesson-actions">
      <a className="button" href={trainLink(course.id)}>练习本单元</a>
      <button className="secondary" aria-pressed={completed} onClick={() => update(previous => ({
        ...previous, visited: [...new Set([...previous.visited, course.id])],
        completed: previous.completed.includes(course.id) ? previous.completed.filter(id => id !== course.id) : [...previous.completed, course.id],
      }))}>{completed ? '取消完成标记' : '标记为学完'}</button>
    </div>
  </>;
}

function QuestionForm({ question, save }: { question: Question; save: (id: string, correct: boolean) => void }) {
  const [selection, setSelection] = useState<number>();
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<boolean>();
  const [error, setError] = useState('');
  const resultRef = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);
  const done = feedback !== undefined;

  useEffect(() => {
    if (done) resultRef.current?.focus();
  }, [done]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted.current) return;
    const value = question.options ? selection : parseNumeric(answer);
    if (value === undefined || value === null) {
      setError(question.options ? '请先选择一个答案。' : '请输入有效数值，例如 0.5、1/2、50% 或 √2。');
      return;
    }
    const correct = checkAnswer(question, value);
    submitted.current = true;
    setError('');
    save(question.id, correct);
    setFeedback(correct);
  }

  return <form className="question" onSubmit={submit}>
    <fieldset disabled={done}>
      <legend>{question.title}</legend>
      {question.options ? <div className="answer-options">
        {question.options.map((option, index) =>
          <label key={option} className={done && index === question.answer ? 'correct-option' : undefined}>
            <input type="radio" name={question.id} checked={selection === index} onChange={() => setSelection(index)} />
            <span>{String.fromCharCode(65 + index)}. {option}</span>
          </label>)}
      </div> : <label className="input-label">数值答案
        <input type="text" maxLength={100} autoComplete="off" placeholder="例如 1/2" value={answer} onChange={event => setAnswer(event.target.value)} />
      </label>}
    </fieldset>
    {error && <p className="warning" role="alert">{error}</p>}
    {done ? <>
      <div ref={resultRef} tabIndex={-1} className={feedback ? 'answer-feedback correct' : 'answer-feedback'}>
        <strong>{feedback ? '回答正确' : '回答有误，已记入错题本'}</strong>
        <p>正确答案：{question.options?.[question.answer] ?? question.answer}</p>
        <Steps steps={question.steps} />
      </div>
      <button type="button" className="secondary" onClick={() => {
        submitted.current = false;
        setFeedback(undefined);
        setSelection(undefined);
        setAnswer('');
      }}>重新作答</button>
    </> : <button type="submit">提交答案</button>}
  </form>;
}

function Training({ id, question, update }: { id?: string; question?: string; update: Update }) {
  const target = question ? questionIndex.get(question) : undefined;
  const [chapter, setChapter] = useState(target?.course.id ?? (id && courseIndex.has(id) ? id : ''));
  const [difficulty, setDifficulty] = useState<Difficulty | ''>(target?.question.difficulty ?? '');
  const [active, setActive] = useState(target?.question.id ?? '');
  const list = courses.filter(course => !chapter || chapter === course.id)
    .flatMap(course => course.questions.filter(item => !difficulty || item.difficulty === difficulty));
  const picked = list.find(item => item.id === active) ?? list[0];
  const position = list.indexOf(picked);

  return <>
    <div className="page-heading"><h1 tabIndex={-1}>训练中心</h1><p>按单元和难度选题，提交后查看分步解析。</p></div>
    <section className="panel">
      <div className="filters">
        <label>单元
          <select value={chapter} onChange={event => { setChapter(event.target.value); setActive(''); }}>
            <option value="">全部单元</option>
            {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </label>
        <label>难度
          <select value={difficulty} onChange={event => { setDifficulty(event.target.value as Difficulty | ''); setActive(''); }}>
            <option value="">全部难度</option><option>基础</option><option>综合</option>
          </select>
        </label>
      </div>
      {picked ? <>
        <div className="question-nav">
          <span aria-live="polite">第 {position + 1} / {list.length} 题 · {questionIndex.get(picked.id)?.course.title} · {picked.difficulty}</span>
          <div className="actions">
            <button className="secondary" disabled={position === 0} onClick={() => setActive(list[position - 1].id)}>上一题</button>
            <button className="secondary" disabled={position === list.length - 1} onClick={() => setActive(list[position + 1].id)}>下一题</button>
          </div>
        </div>
        <QuestionForm key={picked.id} question={picked} save={(problem, correct) => update(prev => recordAttempt(prev, problem, correct))} />
      </> : <p>该条件下没有题目，请调整单元或难度。</p>}
    </section>
  </>;
}

function Mistakes({ data, update }: { data: LearningData; update: Update }) {
  const [chapter, setChapter] = useState('');
  const [status, setStatus] = useState('pending');
  const mistakes = courses.filter(course => !chapter || chapter === course.id).flatMap(course =>
    course.questions.filter(question => {
      const entry = data.attempts[question.id];
      return entry?.wrong > 0 && (status === 'all' || entry.mastered === (status === 'mastered'));
    }).map(question => ({ course, question, entry: data.attempts[question.id] })));
  return <>
    <div className="page-heading"><h1 tabIndex={-1}>错题本</h1><p>答错的题目会自动保存。重做后可以手动标记掌握。</p></div>
    <section className="panel">
      <div className="filters">
        <label>单元
          <select value={chapter} onChange={event => setChapter(event.target.value)}>
            <option value="">全部单元</option>{courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
          </select>
        </label>
        <label>掌握状态
          <select value={status} onChange={event => setStatus(event.target.value)}><option value="pending">待复习</option><option value="mastered">已掌握</option><option value="all">全部状态</option></select>
        </label>
      </div>
      {mistakes.length ? <ul className="review-list">{mistakes.map(({ course, question, entry }) =>
        <li key={question.id}>
          <div><span className="meta">{course.title} · 答错 {entry.wrong} 次</span><strong>{question.title}</strong></div>
          <div className="actions">
            <a className="button" href={trainLink(course.id, question.id)}>重做</a>
            <button className="secondary" onClick={() => update(previous => {
              const latest = previous.attempts[question.id];
              if (!latest) return previous;
              return { ...previous, attempts: { ...previous.attempts, [question.id]: { ...latest, mastered: !latest.mastered } } };
            })}>{entry.mastered ? '恢复待复习' : '标记掌握'}</button>
          </div>
        </li>)}</ul> : <p className="empty">当前筛选下没有错题。<a className="text-link" href="#train">去训练中心</a></p>}
    </section>
  </>;
}

async function exportBackup(data: LearningData) {
  const name = `mathlab-备份-${new Date().toISOString().slice(0, 10)}.json`;
  const json = JSON.stringify(data, null, 2);
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: json, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'MathLab 学习记录备份', files: [uri] });
    return '已打开系统分享。';
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return '已发起备份下载。';
}

function Settings({ data, update, install }: { data: LearningData; update: Update; install: InstallEvent | null }) {
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<LearningData | 'clear' | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 250_000) throw new Error('备份文件过大。');
      setPending(parseBackup(await file.text()));
      setNotice('');
    } catch (error) {
      setNotice(error instanceof SyntaxError ? '无法读取 JSON 备份，请选择 MathLab 导出的文件。' :
        error instanceof Error ? error.message : '读取备份失败。');
    }
  }

  return <>
    <div className="page-heading"><h1 tabIndex={-1}>设置与备份</h1><p>学习记录保存在当前设备，可以用 JSON 文件转移。</p></div>
    <div className="settings-grid">
      <section className="panel">
        <h2>显示</h2>
        <div className="filters">
          <label>配色<select value={data.theme} onChange={event => {
            const theme = event.target.value === 'light' ? 'light' : 'dark';
            update(previous => ({ ...previous, theme }));
          }}><option value="dark">深色</option><option value="light">浅色</option></select></label>
          <label>玻璃效果<select value={data.quality} onChange={event => {
            const quality = event.target.value === 'high' ? 'high' : 'low';
            update(previous => ({ ...previous, quality }));
          }}><option value="low">低画质</option><option value="high">高画质</option></select></label>
        </div>
        <h2>安装与离线</h2>
        {Capacitor.isNativePlatform() ? <p>课程资源随 Android 应用安装，可直接离线使用。</p> :
          <p>首次在线打开后，待离线资源缓存完成即可断网学习。支持的浏览器可从地址栏或菜单安装。iPad 或 iPhone 可在 Safari 的分享菜单中选“添加到主屏幕”。</p>}
        {install && <button onClick={async () => {
          try { await install.prompt(); setNotice((await install.userChoice).outcome === 'accepted' ? '已确认安装。' : '已取消安装。'); }
          catch { setNotice('请从浏览器菜单尝试安装。'); }
        }}>安装 MathLab</button>}
      </section>
      <section className="panel">
        <h2>本地学习记录</h2>
        <div className="actions">
          <button onClick={async () => {
            try { setNotice(await exportBackup(data)); }
            catch { setNotice('备份未导出，请重试或检查系统分享是否可用。'); }
          }}>导出备份</button>
          <button className="secondary" onClick={() => input.current?.click()}>导入备份</button>
          <button className="danger" onClick={() => { setPending('clear'); setNotice(''); }}>清空学习记录</button>
          <input ref={input} type="file" accept=".json,application/json" hidden onChange={importBackup} aria-label="选择备份文件" />
        </div>
        {pending && <div className="confirm" role="region" aria-label="确认更改">
          <p>{pending === 'clear' ? '清空后，学习进度、收藏和答题记录都会删除。显示设置会保留。' :
            `备份含 ${pending.visited.length} 个已访问单元和 ${Object.keys(pending.attempts).length} 条答题记录。恢复会替换本机当前记录和显示设置。`}</p>
          <div className="actions">
            <button onClick={() => {
              const saved = pending === 'clear' ? update(previous => ({ ...emptyData(), theme: previous.theme, quality: previous.quality }), true) :
                update(() => pending, true);
              setNotice(saved ? pending === 'clear' ? '学习记录已清空。' : '备份已恢复。' : '本页已应用更改，但无法保存到设备。');
              setPending(null);
            }}>{pending === 'clear' ? '确认清空' : '确认恢复'}</button>
            <button className="secondary" onClick={() => setPending(null)}>取消</button>
          </div>
        </div>}
        <p role="status">{notice}</p>
      </section>
    </div>
  </>;
}

function Search() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const value = query.trim().toLowerCase();
  const results = value ? courses.filter(course =>
    [course.title, course.summary, ...course.concepts.map(concept => concept.title)].some(text => text.toLowerCase().includes(value))) : [];
  return <div className="search" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === 'Escape') {
      setOpen(false);
      event.currentTarget.querySelector('input')?.focus();
    }
  }}>
    <form role="search" onSubmit={event => {
      event.preventDefault();
      if (results.length) { window.location.hash = lessonLink(results[0].id); setOpen(false); setQuery(''); }
    }}>
      <input type="search" placeholder="搜索课程" aria-label="搜索课程" value={query}
        onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setOpen(true); }} />
    </form>
    {open && value && <div className="search-results">
      {results.length ? <ul aria-label="搜索结果">{results.map(course =>
        <li key={course.id}><a href={lessonLink(course.id)} onClick={() => { setQuery(''); setOpen(false); }}>{course.title}<span aria-hidden="true">→</span></a></li>)}</ul> :
        <p role="status">没有找到课程。试试“函数”或“向量”。</p>}
    </div>}
  </div>;
}

export function App() {
  const [route, setRoute] = useState(getRoute);
  const { data, update, warning } = useLearning();
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [workerStatus, setWorkerStatus] = useState('');
  const main = useRef<HTMLElement>(null);
  const changed = useRef(false);
  const applyUpdate = useRef(update);
  applyUpdate.current = update;

  useEffect(() => {
    const next = () => { changed.current = true; setRoute(getRoute()); };
    window.addEventListener('hashchange', next);
    const offer = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); };
    const installed = () => setInstall(null);
    const worker = (event: Event) => setWorkerStatus((event as CustomEvent<string>).detail);
    window.addEventListener('beforeinstallprompt', offer);
    window.addEventListener('appinstalled', installed);
    window.addEventListener('mathlab-worker', worker);
    return () => {
      window.removeEventListener('hashchange', next);
      window.removeEventListener('beforeinstallprompt', offer);
      window.removeEventListener('appinstalled', installed);
      window.removeEventListener('mathlab-worker', worker);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = data.theme;
    document.documentElement.dataset.quality = data.quality;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', data.theme === 'light' ? '#e6f2fa' : '#101a27');
  }, [data.theme, data.quality]);

  useEffect(() => {
    if (route.page === 'lesson') {
      const id = route.id;
      applyUpdate.current(previous => ({ ...previous, last: id, visited: [...new Set([...previous.visited, id])] }));
    }
    if (changed.current) {
      window.scrollTo(0, 0);
      main.current?.querySelector('h1')?.focus({ preventScroll: true });
    }
  }, [route]);

  const selected = route.page === 'lesson' ? 'map' : route.page;
  const lesson = route.page === 'lesson' ? courseIndex.get(route.id) : undefined;
  return <div className="app-shell">
    <a className="skip-link" href="#main" onClick={event => {
      event.preventDefault();
      main.current?.focus();
    }}>跳到学习内容</a>
    <aside className="sidebar">
      <a className="brand" href="#home" aria-label="MathLab 学习概览"><span className="brand-symbol" aria-hidden="true">ƒ</span><strong>MathLab</strong></a>
      <nav aria-label="主导航">
        {nav.map(item => <a href={`#${item.page}`} key={item.page} aria-current={selected === item.page ? 'page' : undefined}>
          <span className="nav-icon" aria-hidden="true">{item.icon}</span>{item.title}
        </a>)}
      </nav>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <span className="site-context">高中数学 · 人教 A 版</span>
        <Search />
      </header>
      <main id="main" ref={main} tabIndex={-1}>
        {warning && <p className="warning" role="alert">{warning}</p>}
        {workerStatus && <p className="pwa-status" role="status">{workerStatus}</p>}
        {route.page === 'home' && <Home data={data} />}
        {route.page === 'map' && <KnowledgeMap data={data} />}
        {lesson && <Lesson key={lesson.id} course={lesson} data={data} update={update} />}
        {route.page === 'train' && <Training key={`${route.id}/${route.question}`} id={route.id} question={route.question} update={update} />}
        {route.page === 'mistakes' && <Mistakes data={data} update={update} />}
        {route.page === 'settings' && <Settings data={data} update={update} install={install} />}
      </main>
    </div>
  </div>;
}

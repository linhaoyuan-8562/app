import { useEffect, useRef, useState } from 'react';
import { evaluateExperiment, experiments, format, type Point, type Scene } from './experiments';

const palette = {
  dark: { blue: '#80dbf7', orange: '#ffbd80', green: '#80e2bd', muted: '#a5bed0', grid: '#314a61', background: '#101f30' },
  light: { blue: '#006887', orange: '#a44c00', green: '#096b50', muted: '#38566a', grid: '#c5d9e5', background: '#edf7fb' },
};

function draw(canvas: HTMLCanvasElement, scene: Scene, theme: keyof typeof palette) {
  const { width, height } = canvas.getBoundingClientRect();
  if (width < 1 || height < 1) return;
  const dpi = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpi);
  canvas.height = Math.round(height * dpi);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const colors = palette[theme];
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.font = '12px system-ui, sans-serif';
  const [xmin, xmax, ymin, ymax] = scene.bounds ?? [-5, 5, -5, 5];
  const sx = (width - 30) / (xmax - xmin);
  const sy = (height - 34) / (ymax - ymin);
  const xScale = scene.equalScale ? Math.min(sx, sy) : sx;
  const yScale = scene.equalScale ? Math.min(sx, sy) : sy;
  const x = (value: number) => width / 2 + (value - (xmin + xmax) / 2) * xScale;
  const y = (value: number) => height / 2 - (value - (ymin + ymax) / 2) * yScale;

  const line = (points: Point[]) => {
    ctx.beginPath();
    let connected = false;
    for (const point of points) {
      if (!point.every(Number.isFinite)) {
        connected = false;
        continue;
      }
      const px = x(point[0]);
      const py = y(point[1]);
      if (connected) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
      connected = true;
    }
    ctx.stroke();
  };

  if (scene.xLabel || scene.yLabel) {
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    const gridSteps = [0.25, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500];
    const xStep = gridSteps.find(step => (xmax - xmin) / step <= Math.max(5, width / 33)) ?? 1000;
    const yStep = gridSteps.find(step => (ymax - ymin) / step <= 8) ?? 1000;
    for (let i = Math.ceil(xmin / xStep) * xStep; i <= xmax; i += xStep) line([[i, ymin], [i, ymax]]);
    for (let i = Math.ceil(ymin / yStep) * yStep; i <= ymax; i += yStep) line([[xmin, i], [xmax, i]]);
    ctx.strokeStyle = colors.muted;
    ctx.fillStyle = colors.muted;
    ctx.textAlign = 'left';
    if (scene.xLabel) {
      line([[xmin, 0], [xmax, 0]]);
      const size = ctx.measureText(scene.xLabel).width;
      ctx.fillText(scene.xLabel, Math.min(width - size - 10, x(xmax) - size), Math.max(16, y(0) - 8));
    }
    if (scene.yLabel) {
      line([[0, ymin], [0, ymax]]);
      ctx.fillText(scene.yLabel, x(0) + 7, Math.max(15, y(ymax)));
      if (x(0) > 42) {
        ctx.textAlign = 'right';
        for (let tick = Math.ceil(ymin / yStep) * yStep; tick <= ymax; tick += yStep) {
          if (tick !== 0 && y(tick) > 24 && y(tick) < height - 8) ctx.fillText(format(tick), x(0) - 5, y(tick) - 3);
        }
        ctx.textAlign = 'left';
      }
    }
  }
  for (const mark of scene.marks) {
    ctx.strokeStyle = ctx.fillStyle = colors[mark.tone];
    ctx.lineWidth = mark.tone === 'muted' ? 1.15 : 2.25;
    ctx.setLineDash(mark.kind === 'path' && mark.dashed ? [5, 5] : []);
    if (mark.kind === 'path') {
      line(mark.points);
      continue;
    }
    const [px, py] = [x(mark.at[0]), y(mark.at[1])];
    if (mark.kind === 'circle') {
      ctx.beginPath();
      ctx.ellipse(px, py, mark.radius * xScale, mark.radius * yScale, 0, 0, 2 * Math.PI);
      ctx.stroke();
    } else if (mark.kind === 'point') {
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, 2 * Math.PI);
      if (mark.open) ctx.fillStyle = colors.background;
      ctx.fill();
      if (mark.open) ctx.stroke();
    } else if (mark.kind === 'bar') {
      const baseline = y(0);
      const pixels = mark.width * xScale;
      ctx.fillRect(px - pixels / 2, py, pixels, baseline - py);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(mark.text, px, py + 3);
    }
  }
}

export function Lab({ id, theme }: { id: string; theme: 'dark' | 'light' }) {
  const model = experiments[id];
  const [values, setValues] = useState(() => model.controls.map(control => control.initial));
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = evaluateExperiment(id, values);
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const render = () => draw(element, scene, theme);
    const observer = new ResizeObserver(render);
    observer.observe(element);
    render();
    return () => observer.disconnect();
  }, [scene, theme]);

  return <section className="panel lab-panel" aria-labelledby="lab-heading">
    <h2 id="lab-heading">{model.title}</h2>
    <p className="lab-hint">{model.hint}</p>
    <div className="lab">
      <div>
        <canvas ref={canvas} role="img" aria-label={model.title} aria-describedby="lab-result" />
        <p id="lab-result" className="lab-result" aria-live="polite">{scene.summary}</p>
      </div>
      <div className="lab-controls">
        {model.controls.map((control, i) =>
          <label className="slider" key={control.name}>
            <span>{control.name}</span>
            <output>{format(values[i])}</output>
            <input type="range" min={control.min} max={control.max} step={control.step} value={values[i]}
              aria-label={control.name} onChange={event => {
                const value = Number(event.target.value);
                setValues(previous => previous.map((old, index) => index === i ? value : old));
              }} />
          </label>
        )}
        <button className="secondary" onClick={() => setValues(model.controls.map(control => control.initial))}>重置实验</button>
      </div>
    </div>
  </section>;
}

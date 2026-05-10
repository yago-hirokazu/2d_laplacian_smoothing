class Vertex {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.nx = 0;
    this.ny = 0;
    this.K = 0;
  }
  clone() { return new Vertex(this.x, this.y); }
}

class Polyline {
  constructor() {
    this.vertices = [];
    this.dense = false;
  }
  get vertex_N() { return this.vertices.length; }
  init() {
    this.vertices = [];
    this.dense = false;
  }
  appendVertex(x, y) {
    this.vertices.push(new Vertex(x, y));
  }
  clone() {
    const p = new Polyline();
    p.vertices = this.vertices.map(v => v.clone());
    p.dense = this.dense;
    return p;
  }
}

function norm(x, y) {
  return Math.sqrt(x * x + y * y);
}

function drawPolyline(ctx, polyline, options = {}) {
  const { showVectors = false } = options;
  const pts = polyline.vertices;

  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = 'rgb(240,255,240)';
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

  if (pts.length === 0) return;

  ctx.strokeStyle = 'black';
  ctx.fillStyle = 'black';
  ctx.lineWidth = 1;

  if (pts.length >= 2) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.stroke();
  }

  for (const v of pts) {
    ctx.beginPath();
    ctx.arc(v.x, v.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (showVectors && pts.length >= 3) {
    drawUpdateVectors(ctx, pts);
  }
}

function drawUpdateVectors(ctx, pts) {
  ctx.strokeStyle = 'magenta';
  ctx.fillStyle = 'magenta';
  for (let i = 0; i < pts.length; i++) {
    const v = pts[i];
    const next = pts[(i + 1) % pts.length];
    const dx = next.x - v.x;
    const dy = next.y - v.y;
    const d = norm(dx, dy);
    if (d <= 1e-9) continue;
    const x1 = v.x + dx / 2;
    const y1 = v.y + dy / 2;
    const x2 = x1 + (dy / d) * 50;
    const y2 = y1 - (dx / d) * 50;
    drawArrow(ctx, x1, y1, x2, y2, 5);
  }
}

function drawArrow(ctx, x1, y1, x2, y2, headSize) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headSize * Math.cos(angle - Math.PI / 6), y2 - headSize * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headSize * Math.cos(angle + Math.PI / 6), y2 - headSize * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function resampleClosedPolyline(vertices, lo = 15, hi = 50) {
  if (vertices.length < 3) return vertices.map(v => v.clone());

  const next = [];
  const n = vertices.length;

  for (let i = 0; i < n; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = norm(dx, dy);

    if (d >= lo || next.length < 3) {
      next.push(a.clone());
    }

    const samples = Math.ceil(d / hi);
    for (let j = 1; j < samples; j++) {
      next.push(new Vertex(a.x + dx * j / samples, a.y + dy * j / samples));
    }
  }

  return next.slice(0, 1000);
}

function laplacianStep(vertices, stepSize) {
  const n = vertices.length;
  if (n < 3) return vertices.map(v => v.clone());

  const xNew = new Array(n);
  const yNew = new Array(n);

  for (let i = 0; i < n; i++) {
    const v = vertices[i];
    const prev = vertices[(i - 1 + n) % n];
    const next = vertices[(i + 1) % n];

    const vxPrev = prev.x - v.x;
    const vyPrev = prev.y - v.y;
    const vxNext = next.x - v.x;
    const vyNext = next.y - v.y;

    xNew[i] = v.x + stepSize * (0.5 * vxPrev + 0.5 * vxNext);
    yNew[i] = v.y + stepSize * (0.5 * vyPrev + 0.5 * vyNext);
  }

  return vertices.map((_, i) => new Vertex(xNew[i], yNew[i]));
}

class App {
  constructor() {
    this.inputCanvas = document.getElementById('inputCanvas');
    this.outputCanvas = document.getElementById('outputCanvas');
    this.inputCtx = this.inputCanvas.getContext('2d');
    this.outputCtx = this.outputCanvas.getContext('2d');

    this.inputPolyline = new Polyline();
    this.outputPolyline = new Polyline();
    this.originalOutput = new Polyline();
    this.timer = null;

    this.inputCanvas.addEventListener('click', e => this.addInputVertex(e));
    document.getElementById('applyBtn').addEventListener('click', () => this.apply());
    document.getElementById('undoBtn').addEventListener('click', () => this.undo());
    document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    document.getElementById('showVectors').addEventListener('change', () => this.repaint());

    this.repaint();
  }

  canvasPoint(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height,
    };
  }

  addInputVertex(event) {
    const p = this.canvasPoint(this.inputCanvas, event);
    this.inputPolyline.appendVertex(p.x, p.y);
    this.outputPolyline = this.inputPolyline.clone();
    this.originalOutput = this.inputPolyline.clone();
    this.repaint();
  }

  apply() {
    if (this.inputPolyline.vertex_N < 3) return;
    clearInterval(this.timer);

    const iter = Math.max(1, parseInt(document.getElementById('iteration').value, 10) || 1);
    const stepSize = parseFloat(document.getElementById('stepSize').value) || 0.0;

    this.outputPolyline = this.inputPolyline.clone();
    this.originalOutput = this.outputPolyline.clone();

    let i = 0;
    this.timer = setInterval(() => {
      if (i >= iter) {
        clearInterval(this.timer);
        this.timer = null;
        return;
      }

      if (!this.outputPolyline.dense) this.outputPolyline.dense = true;
      this.outputPolyline.vertices = resampleClosedPolyline(this.outputPolyline.vertices, 15, 50);
      this.outputPolyline.vertices = laplacianStep(this.outputPolyline.vertices, stepSize);
      i++;
      this.repaint();
    }, 50);
  }

  undo() {
    clearInterval(this.timer);
    this.timer = null;
    this.outputPolyline = this.originalOutput.clone();
    this.repaint();
  }

  reset() {
    clearInterval(this.timer);
    this.timer = null;
    this.inputPolyline.init();
    this.outputPolyline.init();
    this.originalOutput.init();
    this.repaint();
  }

  repaint() {
    const showVectors = document.getElementById('showVectors').checked;
    drawPolyline(this.inputCtx, this.inputPolyline, { showVectors: false });
    drawPolyline(this.outputCtx, this.outputPolyline, { showVectors });
  }
}

window.addEventListener('DOMContentLoaded', () => new App());

// Project a rotating tube along a closed trefoil. The centre line and
// perpendicular frames are computed once and depth-sorted on each redraw.
{
  const canvas = document.querySelector('#field')
  const ctx = canvas.getContext('2d'),
    motion = document.querySelector('#motion')
  const { sin, cos, PI, hypot } = Math,
    tau = 2 * PI
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduce.matches,
    visible = false,
    frame = 0,
    last = 0,
    clock = 0,
    W,
    H,
    scale = 1
  const count = 330,
    sides = 52
  const cross = ([x, y, z], [a, b, c]) => [
    y * c - z * b,
    z * a - x * c,
    x * b - y * a,
  ]
  const unit = (v) => v.map((n) => n / hypot(...v))
  function ring(i) {
    const t = (tau * i) / count
    const centre = [
      sin(t) + 2 * sin(2 * t),
      cos(t) - 2 * cos(2 * t),
      -1.18 * sin(3 * t),
    ]
    const tangent = unit([
      cos(t) + 4 * cos(2 * t),
      -sin(t) + 4 * sin(2 * t),
      -3.54 * cos(3 * t),
    ])
    const width = 0.73 + 0.12 * cos(3 * t + 0.2)
    const normal = unit(cross(tangent, [0, 0, 1])),
      binormal = cross(normal, tangent)
    const samples = Array.from({ length: sides }, (_, j) => {
      const a = (tau * j) / sides + 3 * t + 0.55 * sin(3 * t)
      const r = width * (1 + 0.055 * cos(a * 4))
      const [x, y, z] = centre.map(
        (n, k) => n + r * (normal[k] * cos(a) + binormal[k] * sin(a)),
      )
      return { x, y, z, u: 0, v: 0 }
    })
    return { i, centre, samples, depth: 0 }
  }
  const mesh = Array.from({ length: count }, (_, i) => ring(i)),
    layers = mesh.slice()
  function guide() {
    const r = scale * 3.5
    ctx.lineWidth = 0.7
    ctx.strokeStyle = 'rgba(122,63,36,.19)'
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, tau)
    ctx.stroke()
    ctx.setLineDash([2, 5])
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.73, 0, tau)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.ellipse(0, 0, r * 1.18, r * 0.57, -0.47, 0, tau)
    ctx.stroke()
    ctx.fillStyle = 'rgba(116,35,19,.40)'
    for (let x = -9; x <= 9; x++)
      for (let y = -8; y <= 8; y++) {
        if (x * x + y * y > 100) continue
        const a = (x * r) / 7.5,
          b = (y * r) / 7.5
        if (Math.abs(x) === 7 && Math.abs(y) === 6) {
          ctx.fillRect(a - 4, b, 9, 0.8)
          ctx.fillRect(a, b - 4, 0.8, 9)
        } else ctx.fillRect(a, b, 0.95, 0.95)
      }
    for (const j of [0.04, 1.28, 2.9, 4.08, 5.52]) {
      ctx.beginPath()
      ctx.arc(r * cos(j), r * sin(j), 2.4, 0, tau)
      ctx.fill()
    }
  }
  function draw() {
    if (!ctx || !W) return
    ctx.clearRect(0, 0, W, H)
    ctx.save()
    ctx.translate(W * 0.504, H * 0.495 - (W < 480 ? 11 : 4))
    guide()
    const a = 0.29 + 0.42 * sin(clock * 0.32),
      b = 0.21 + 0.31 * sin(clock * 0.28),
      c = 0.35 + 0.13 * sin(clock * 0.45)
    const sa = sin(a),
      sb = sin(b),
      sc = sin(c),
      ca = cos(a),
      cb = cos(b),
      cc = cos(c)
    for (const r of mesh) {
      const [x, y, z] = r.centre
      r.depth = (z * ca + y * sa) * cb - x * sb
      for (const p of r.samples) {
        const y1 = p.y * ca - p.z * sa,
          z1 = p.z * ca + p.y * sa
        const x2 = p.x * cb + z1 * sb,
          z2 = z1 * cb - p.x * sb
        const s = scale * (1 + 0.032 * z2)
        p.u = s * (x2 * cc - y1 * sc)
        p.v = s * (x2 * sc + y1 * cc)
      }
    }
    layers.sort((x, y) => x.depth - y.depth)
    const size = Math.max(0.6, scale / 78)
    for (const layer of layers) {
      const dots = layer.samples,
        prev = mesh[(layer.i + 1) % count].samples
      const light = Math.max(0, Math.min(1, 0.48 - layer.depth * 0.29))
      const red = Math.round(117 + 92 * light),
        green = Math.round(5 + 70 * light),
        blue = Math.round(33 + 40 * light)
      const ink = 'rgb(' + red + ',' + green + ',' + blue + ')'
      ctx.strokeStyle = ink
      ctx.fillStyle = ink
      ctx.lineWidth = 0.69 * size
      ctx.globalAlpha = 0.48 - 0.1 * light
      ctx.beginPath()
      for (let j = 0; j < sides; j++) {
        const p = dots[j],
          q = prev[j]
        ctx.moveTo(p.u, p.v)
        ctx.lineTo(q.u, q.v)
      }
      ctx.stroke()
      if (layer.i % 3 === 0) {
        ctx.globalAlpha = 0.23
        ctx.beginPath()
        for (const p of dots) ctx.lineTo(p.u, p.v)
        ctx.closePath()
        ctx.stroke()
      }
      ctx.globalAlpha = 0.94 - 0.18 * light
      ctx.beginPath()
      for (let j = layer.i % 2; j < sides; j += 2) {
        const p = dots[j],
          radius = (j % 9 === 0 ? 1.75 : 1.04) * size
        ctx.moveTo(p.u + radius, p.v)
        ctx.arc(p.u, p.v, radius, 0, tau)
      }
      ctx.fill()
    }
    ctx.restore()
  }
  function animate(now) {
    frame = 0
    if (paused || !visible || document.hidden) return
    if (now - last >= 60) {
      clock += Math.min(0.09, (now - last) / 1000)
      last = now
      draw()
    }
    frame = requestAnimationFrame(animate)
  }
  function sync() {
    cancelAnimationFrame(frame)
    motion.classList.toggle('paused', paused)
    motion.setAttribute(
      'aria-label',
      paused ? 'Play animation' : 'Pause animation',
    )
    if (!paused && visible) frame = requestAnimationFrame(animate)
  }
  function fit() {
    const d = Math.min(window.devicePixelRatio || 1, 2)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = W * d
    canvas.height = H * d
    ctx.setTransform(d, 0, 0, d, 0, 0)
    scale = Math.min(W / 7.98, H / 7.76)
    draw()
  }
  motion.onclick = () => {
    paused = !paused
    sync()
  }
  reduce.addEventListener('change', () => {
    paused = reduce.matches
    sync()
  })
  document.addEventListener('visibilitychange', sync)
  new ResizeObserver(fit).observe(canvas)
  new IntersectionObserver(([v]) => {
    visible = v.isIntersecting
    sync()
  }).observe(canvas)
  fit()
}

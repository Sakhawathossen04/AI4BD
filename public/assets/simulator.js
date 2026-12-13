function initSimulator() {
  // Independent educational model, not the unavailable original simulator formula.
  const controls = [...document.querySelectorAll('[data-group]')]
  if (controls.length) {
    const state = { diversity: 50, quality: 60 }
    const clamp = (n) => Math.min(100, Math.max(0, n))
    function update(initial = false) {
      const change = 0.58 * (state.diversity - 50) + 0.42 * (state.quality - 60)
      const bias = Math.round(clamp(50 - change)),
        accuracy = Math.round(clamp(50 + change))
      const represented = ((4.4 * state.diversity) / 100).toFixed(2)
      document.querySelector('#bias').value = `${bias}%`
      document.querySelector('#accuracy').value = `${accuracy}%`
      document.querySelector('#represented').value = `${represented}M`
      document.querySelector('#bias-bar').style.width = `${bias}%`
      document.querySelector('#accuracy-bar').style.width = `${accuracy}%`
      document.querySelector('#sim-status').textContent = initial
        ? 'Simulator ready. Choose a setting to update the illustration.'
        : `Illustration updated: ${state.diversity}% diversity and ${state.quality}% cleaning. Scores are synthetic, not measured.`
      controls.forEach((b) =>
        b.setAttribute(
          'aria-pressed',
          String(Number(b.dataset.value) === state[b.dataset.group]),
        ),
      )
    }
    controls.forEach((b) =>
      b.addEventListener('click', () => {
        state[b.dataset.group] = Number(b.dataset.value)
        update()
      }),
    )
    document.querySelector('#sim-reset')?.addEventListener('click', () => {
      state.diversity = 50
      state.quality = 60
      update(true)
    })
    update(true)
  }
}
initSimulator()

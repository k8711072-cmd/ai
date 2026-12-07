export function mountSettingsUi(opts: {
  initialBaseUrl: string
  initialToken: string
  onSave: (baseUrl: string, token: string) => void
  onProbe: () => void
}): { setStatus: (s: string) => void } {
  const baseEl = document.getElementById('baseUrl') as HTMLInputElement
  const tokenEl = document.getElementById('accessToken') as HTMLInputElement
  const saveBtn = document.getElementById('saveBtn') as HTMLButtonElement
  const probeBtn = document.getElementById('probeBtn') as HTMLButtonElement
  const status = document.getElementById('status') as HTMLDivElement

  baseEl.value = opts.initialBaseUrl
  tokenEl.value = opts.initialToken

  saveBtn.addEventListener('click', () => {
    opts.onSave(baseEl.value.trim(), tokenEl.value.trim())
  })
  probeBtn.addEventListener('click', () => opts.onProbe())

  return {
    setStatus(s: string) {
      status.textContent = s
    },
  }
}

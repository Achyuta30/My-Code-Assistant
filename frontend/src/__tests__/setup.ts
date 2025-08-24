import { vi } from 'vitest'
import '@testing-library/jest-dom'

// Basic mocks

// mock fetch
(global as any).fetch = vi.fn()

// mock clipboard
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn().mockImplementation(() => Promise.resolve()),
  },
})

// mock URL
;(global as any).URL.createObjectURL = vi.fn(() => 'mocked-url')
;(global as any).URL.revokeObjectURL = vi.fn()

// mock clicks
HTMLAnchorElement.prototype.click = vi.fn()

// quiet console
;(global as any).console = {
  ...console,
  log: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}
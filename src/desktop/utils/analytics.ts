// Thin wrapper around the self-hosted Umami tracker (injected by vite.config.ts in production only).
// In dev, or when the script is blocked or not loaded yet, calls are silently dropped.

type UmamiEventData = Record<string, string | number | boolean>

declare global {
  interface Window {
    umami?: { track: (event: string, data?: UmamiEventData) => void }
  }
}

export function trackEvent(event: string, data?: UmamiEventData) {
  try {
    window.umami?.track(event, data)
  } catch {
    // analytics must never break the desktop
  }
}

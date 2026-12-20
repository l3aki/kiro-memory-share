export function useAppApi(): { get: <T = unknown>(path: string, init?: RequestInit) => Promise<T> } {
  throw new Error('useAppApi must be mocked in unit tests')
}

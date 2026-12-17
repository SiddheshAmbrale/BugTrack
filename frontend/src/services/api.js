import axios from 'axios'
import { useEffect, useState } from 'react'
export const base = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1'
const api = axios.create({ baseURL: base, withCredentials: true, timeout: 12000 })
api.interceptors.response.use(
  (r) => r.data.data,
  (e) => {
    if (e.response?.status === 401 && !['/auth/login', '/auth/me'].includes(e.config.url))
      window.dispatchEvent(new Event('expired'))
    throw Error(
      e.response?.data.message || 'Cannot reach BugTrack. Check your connection and try again.',
    )
  },
)
export default api
export function useData(url) {
  const [state, set] = useState({}),
    [version, bump] = useState(0)
  useEffect(() => {
    if (!url) return
    let active = true
    api
      .get(url)
      .then((data) => active && set({ data, url }))
      .catch((e) => active && set({ error: e.message, url }))
    return () => {
      active = false
    }
  }, [url, version])
  return {
    ...(state.url === url ? state : {}),
    reload: () => {
      set({})
      bump((n) => n + 1)
    },
  }
}

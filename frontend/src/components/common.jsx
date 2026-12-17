import { useState, useRef, createContext, useContext } from 'react'
import { Bug, Inbox } from 'lucide-react'
export const Auth = createContext(null),
  useAuth = () => useContext(Auth)
export const statuses = [
    'Open',
    'Assigned',
    'In Progress',
    'Resolved',
    'Ready for Testing',
    'Closed',
    'Reopened',
  ],
  priorities = ['Urgent', 'High', 'Medium', 'Low'],
  severities = ['Critical', 'Major', 'Minor', 'Trivial']
export const date = (d) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
export function Logo() {
  return (
    <strong className="logo">
      <Bug size={28} />
      BugTrack
    </strong>
  )
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox />
      {children || 'No records yet'}
    </div>
  )
}
export function Load({ state, children }) {
  return state.error ? (
    <p role="alert">
      {state.error} <button onClick={state.reload}>Retry</button>
    </p>
  ) : state.data ? (
    children(state.data)
  ) : (
    <p role="status">Loading…</p>
  )
}
export function Tag({ value }) {
  return <span className={'tag ' + value.replaceAll(' ', '')}>{value}</span>
}
export function Options({ items }) {
  return items.map((i) => (
    <option key={i._id || i} value={i._id || i}>
      {i.name || i}
    </option>
  ))
}
export function Field({ label, name, items, area, optional, help, value, ...props }) {
  const attrs = { 'aria-label': label, name, defaultValue: value, required: !optional, ...props }
  return (
    <label>
      {label}
      {items ? (
        <select {...attrs}>
          <option value="">Choose…</option>
          <Options items={items} />
        </select>
      ) : area ? (
        <textarea rows="3" maxLength={5000} {...attrs} />
      ) : (
        <input maxLength={160} {...attrs} />
      )}
      {help && <small>{help}</small>}
    </label>
  )
}
export function Form({ children, submit, action, styleName = '', danger = false }) {
  const lock = useRef(false),
    [busy, set] = useState(false),
    [message, msg] = useState('')
  return (
    <form
      className={styleName}
      onSubmit={async (e) => {
        e.preventDefault()
        if (lock.current) return
        const form = e.currentTarget,
          fd = new FormData(form)
        if (danger && !window.confirm('Archive this record? It will disappear from active views.'))
          return
        lock.current = true
        set(true)
        msg('')
        try {
          await action(Object.fromEntries(fd), fd, form)
          msg('Saved')
        } catch (error) {
          msg(error.message)
        } finally {
          lock.current = false
          set(false)
        }
      }}
    >
      {children}
      <div className="actions">
        <button disabled={busy} className={danger ? 'danger' : ''}>
          {busy ? 'Saving…' : submit}
        </button>
        {message && <span role={message === 'Saved' ? 'status' : 'alert'}>{message}</span>}
      </div>
    </form>
  )
}

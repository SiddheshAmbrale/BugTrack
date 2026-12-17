import { it, expect, vi, afterEach } from 'vitest'
import { render, fireEvent, screen, cleanup, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Form, Field, Load, Tag, Auth } from '../components/common'
import { Table, List } from '../features/issues/List'
import { Login } from '../features/auth/Account'
import { Report } from '../features/issues/Report'
import { Guard } from '../App'
vi.mock('../services/api', () => ({
  default: {},
  useData: (url) => ({
    data: url === '/projects' ? [{ name: 'Web', _id: '1', members: [] }] : { items: [], total: 0 },
  }),
}))
afterEach(cleanup)
const show = (element) =>
  render(
    <MemoryRouter>
      <Auth.Provider value={{}}>{element}</Auth.Provider>
    </MemoryRouter>,
  )
it('requires valid login fields', () => {
  show(<Login />)
  const email = screen.getByLabelText('Email address')
  fireEvent.change(email, { target: { value: 'bad' } })
  expect(email.checkValidity()).toBe(false)
  expect(screen.getByLabelText('Password').required).toBe(true)
})
it('requires reproduction steps but permits missing evidence', () => {
  show(<Report />)
  expect(screen.getByLabelText('Steps to reproduce').checkValidity()).toBe(false)
  expect(screen.getByLabelText(/Evidence/).required).toBe(false)
})
it('shows loading and retry', () => {
  const view = render(<Load state={{}} />)
  screen.getByRole('status')
  const reload = vi.fn()
  view.rerender(<Load state={{ error: 'Offline', reload }} />)
  fireEvent.click(screen.getByText('Retry'))
  expect(reload).toHaveBeenCalled()
})
it('clears issue filters', () => {
  show(<List />)
  const select = screen.getByLabelText('severity')
  fireEvent.change(select, { target: { value: 'Major' } })
  expect(select.value).toBe('Major')
  fireEvent.click(screen.getByText('Clear filters'))
  expect(select.value).toBe('')
})
it('shows empty list', () => {
  show(<Table rows={[]} />)
  screen.getByText('No issues found')
})
it('protects private content', () => {
  show(<Guard allowed={false}>private</Guard>)
  expect(screen.queryByText('private')).toBeNull()
})
it('renders status', () => {
  render(<Tag value="Ready for Testing" />)
  screen.getByText('Ready for Testing')
})
it('blocks duplicate submissions and surfaces API failure', async () => {
  const action = vi.fn().mockRejectedValue(Error('Failed'))
  render(
    <Form submit="Send" action={action}>
      <Field name="title" label="Title" />
    </Form>,
  )
  const f = screen.getByText('Send').form
  fireEvent.submit(f)
  fireEvent.submit(f)
  expect(action).toHaveBeenCalledTimes(1)
  await waitFor(() => screen.getByText('Failed'))
})

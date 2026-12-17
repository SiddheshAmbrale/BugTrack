import { Link, useNavigate } from 'react-router-dom'
import { Form, Field, Logo, useAuth } from '../../components/common'
import api from '../../services/api'
export function Login({ register = false }) {
  const { setUser, notice } = useAuth(),
    go = useNavigate()
  return (
    <main className="login">
      <section>
        <Logo />
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>{notice || 'Manage projects and track issues with your team.'}</p>
        <Form
          key={String(register)}
          submit={register ? 'Create account' : 'Sign in'}
          action={async (data) => {
            setUser(await api.post(register ? '/auth/register' : '/auth/login', data))
            go('/')
          }}
        >
          {register && (
            <>
              <Field label="Display name" name="name" />
              <Field label="Role" name="role" items={['Tester', 'Developer']} />
            </>
          )}
          <Field label="Email address" type="email" name="email" />
          <Field
            label="Password"
            type="password"
            name="password"
            minLength={8}
            help={register ? 'At least 8 characters' : null}
          />
        </Form>
        <Link to={register ? '/login' : '/register'}>
          {register ? 'Back to sign in' : 'Create an account'}
        </Link>
      </section>
    </main>
  )
}
export function Profile() {
  const { user, setUser } = useAuth()
  return (
    <div className="split">
      <section>
        <h2>
          {user.email} · {user.role}
        </h2>
        <Form
          submit="Save profile"
          action={async (data) => setUser(await api.patch('/users/me', data))}
        >
          <Field label="Display name" name="name" value={user.name} />
        </Form>
      </section>
      <section>
        <h2>Change password</h2>
        <Form
          submit="Update password"
          action={async (data, fd, f) => {
            await api.patch('/auth/password', data)
            f.reset()
          }}
        >
          <Field label="Current password" type="password" name="current" />
          <Field label="New password" type="password" name="password" minLength={8} />
        </Form>
      </section>
    </div>
  )
}

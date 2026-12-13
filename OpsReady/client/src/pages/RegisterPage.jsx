import { useState } from 'react';
import { Building2, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, Input } from '../components/common';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    organizationName: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.email.trim() || !form.organizationName.trim()) {
      setError('Name, work email, and organization name are required.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        organizationName: form.organizationName.trim(),
        password: form.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to create account.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-6 sm:p-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
          Create your OpsReady workspace
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Register an engineer account and initialize your organization.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <Input
          label="Full Name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder="Gaurav Sharma"
          icon={User}
          value={form.name}
          onChange={handleChange}
          required
        />

        <Input
          label="Work Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="gaurav@company.io"
          icon={Mail}
          value={form.email}
          onChange={handleChange}
          required
        />

        <Input
          label="Organization Name"
          name="organizationName"
          type="text"
          placeholder="Platform Engineering"
          icon={Building2}
          value={form.organizationName}
          onChange={handleChange}
          required
        />

        <Input
          label="Password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          helperText="Use 8+ characters with a mix of letters and numbers."
          icon={Lock}
          value={form.password}
          onChange={handleChange}
          required
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <Button
          type="submit"
          loading={submitting}
          className="w-full"
          size="lg"
        >
          {submitting ? 'Creating workspace...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
          Sign in
        </Link>
      </p>
    </Card>
  );
}

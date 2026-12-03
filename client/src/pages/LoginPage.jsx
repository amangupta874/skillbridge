import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { loginSchema } from '../schemas/auth.schema.js';
import { fieldErrorsFromApiError } from '../api/client.js';
import Input from '../components/Input.jsx';
import Button from '../components/Button.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import OAuthButtons from '../components/OAuthButtons.jsx';
import usePageTitle from '../utils/usePageTitle.js';

const oauthErrorMessages = {
  access_denied: 'GitHub sign-in was cancelled. You can try again or use your email and password.',
  invalid_state: 'GitHub sign-in could not be verified. Please try again.',
  no_verified_email: 'GitHub did not share a verified email address. Verify an email with GitHub and try again.',
  provider_error: 'GitHub sign-in could not be completed. Please try again.',
};

export default function LoginPage() {
  usePageTitle('Sign in');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState(null);
  const [oauthMessage, setOauthMessage] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const oauthError = params.get('oauth_error');
    if (!oauthError) return;
    setOauthMessage(oauthErrorMessages[oauthError] || null);
    params.delete('oauth_error');
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params}` : '' }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  // If already authenticated, redirect to destination or home
  if (user) {
    const from = location.state?.from || '/';
    return <Navigate to={from} replace />;
  }

  const sessionExpiredMessage = location.state?.message;

  const onSubmit = async (values) => {
    setServerError(null);
    try {
      await login(values);
      const from = location.state?.from || '/';
      navigate(from, { replace: true });
    } catch (error) {
      const fieldErrors = fieldErrorsFromApiError(error);
      const fieldKeys = Object.keys(fieldErrors);

      if (fieldKeys.length > 0) {
        fieldKeys.forEach((key) => {
          setError(key, { type: 'server', message: fieldErrors[key] });
        });
      } else {
        setServerError(error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="auth-intro">
        <h1 className="auth-heading">Sign in to your account</h1>
        <p className="mt-2 text-sm text-slate-700">Pick up where you left off with your projects and teammates.</p>
        <p className="mt-3 text-sm text-slate-700">
          Or{' '}
          <Link to="/register" state={location.state} className="font-medium text-indigo-700 underline hover:text-indigo-900">
            create a new student account
          </Link>
        </p>
      </div>

      {sessionExpiredMessage && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
          {sessionExpiredMessage}
        </div>
      )}

      {serverError && <ErrorBanner error={serverError} onRetry={isSubmitting ? undefined : handleSubmit(onSubmit)} />}

      {oauthMessage && <ErrorBanner error={oauthMessage} />}

      <OAuthButtons />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Input
          id="login-email"
          label="Email Address"
          type="email"
          autoComplete="email"
          required
          placeholder="student@college.edu"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          error={errors.password?.message}
          {...register('password')}
        />

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          className="w-full mt-2" size="lg"
        >
          Sign in
        </Button>
      </form>
    </div>
  );
}


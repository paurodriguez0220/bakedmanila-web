import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactElement } from 'react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { z } from 'zod';
import { login } from '../../api/auth';
import { ApiError } from '../../api/client';
import { Button } from '../../components/button/button';
import { ERROR_CLASS, FIELD_CLASS, LABEL_CLASS } from '../../lib/form-classes';
import { selectIsAuthenticated, useAdminAuthStore } from '../../stores/admin-auth';

const WRONG_CREDENTIALS_MESSAGE = 'Wrong email or password.';
const RATE_LIMIT_MESSAGE = 'Too many attempts — wait a few minutes.';
const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';
const SESSION_EXPIRED_MESSAGE = 'Session expired — please sign in again.';

const INFO_CLASS = 'rounded-xl border border-taupe/40 bg-surface p-3 text-sm text-taupe';

const adminLoginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type AdminLoginForm = z.infer<typeof adminLoginSchema>;

export function AdminLoginPage(): ReactElement {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAdminAuthStore(selectIsAuthenticated);
  const setSession = useAdminAuthStore((state) => state.setSession);
  const [submitError, setSubmitError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sessionExpired = (location.state as { reason?: string } | null)?.reason === 'expired';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (isAuthenticated) {
    return <Navigate to="/admin/orders" replace />;
  }

  async function onSubmit(values: AdminLoginForm): Promise<void> {
    setSubmitError(undefined);
    setIsSubmitting(true);

    try {
      const { token, expiresAtUtc } = await login(values.email, values.password);
      setSession(token, expiresAtUtc, values.email);
      navigate('/admin/orders', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setSubmitError(WRONG_CREDENTIALS_MESSAGE);
        } else if (err.status === 429) {
          setSubmitError(RATE_LIMIT_MESSAGE);
        } else {
          setSubmitError(err.detail ?? err.title);
        }
      } else {
        setSubmitError(GENERIC_ERROR_MESSAGE);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 py-12">
      <div className="w-full max-w-sm rounded-2xl bg-cream p-6">
        <h1 className="font-display text-2xl text-ink">BakedManila — Admin</h1>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
          {sessionExpired ? (
            <p role="alert" className={INFO_CLASS}>
              {SESSION_EXPIRED_MESSAGE}
            </p>
          ) : null}

          {submitError ? (
            <p role="alert" className={ERROR_CLASS}>
              {submitError}
            </p>
          ) : null}

          <div className="flex flex-col gap-1">
            <label htmlFor="email" className={LABEL_CLASS}>
              Email
            </label>
            <input
              id="email"
              type="email"
              className={FIELD_CLASS}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p id="email-error" className={ERROR_CLASS}>
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="password" className={LABEL_CLASS}>
              Password
            </label>
            <input
              id="password"
              type="password"
              className={FIELD_CLASS}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password')}
            />
            {errors.password ? (
              <p id="password-error" className={ERROR_CLASS}>
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" isLoading={isSubmitting} className="w-full">
            Log in
          </Button>
        </form>
      </div>
    </main>
  );
}

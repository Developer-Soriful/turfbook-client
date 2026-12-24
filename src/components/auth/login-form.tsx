"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { GoogleLoginButton } from "@/components/auth/google-login-button";
import { useAuth } from "@/components/providers/auth-provider";
import { ApiError } from "@/lib/api";
import {
  loginSchema,
  type LoginFormValues,
} from "@/lib/auth-schemas";
import { resolvePostLoginPath } from "@/lib/navigation";

export function LoginForm({ nextPath }: { nextPath: string }) {
  const { user, login, loginWithGoogle, status } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (status === "authenticated" && user) {
      router.replace(resolvePostLoginPath(nextPath, user.role));
      router.refresh();
    }
  }, [status, user, nextPath, router]);

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);

    try {
      const nextUser = await login(values);
      router.push(resolvePostLoginPath(nextPath, nextUser.role));
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "Unable to sign in right now. Please try again.",
      );
    }
  }

  async function handleGoogleCredential(idToken: string) {
    const nextUser = await loginWithGoogle(idToken);
    router.push(resolvePostLoginPath(nextPath, nextUser.role));
    router.refresh();
  }

  const registerHref =
    nextPath !== "/" ? `/register?next=${encodeURIComponent(nextPath)}` : "/register";

  return (
    <div>
      <GoogleLoginButton onCredential={handleGoogleCredential} />

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-semibold text-slate-400">or continue with email</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        {serverError ? (
          <p
            role="alert"
            className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {serverError}
          </p>
        ) : null}

        <div>
          <label htmlFor="login-email" className="label-field">
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="input-field"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            disabled={isSubmitting}
            {...register("email")}
          />
          {errors.email ? (
            <p id="login-email-error" className="field-error">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="login-password" className="label-field">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className="input-field"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "login-password-error" : undefined}
            disabled={isSubmitting}
            {...register("password")}
          />
          {errors.password ? (
            <p id="login-password-error" className="field-error">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to TurfBook?{" "}
        <Link href={registerHref} className="font-bold text-emerald-800 hover:text-emerald-600">
          Create an account
        </Link>
      </p>
    </div>
  );
}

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
  registerSchema,
  type RegisterFormValues,
} from "@/lib/auth-schemas";
import { resolvePostLoginPath } from "@/lib/navigation";

export function RegisterForm({ nextPath }: { nextPath: string }) {
  const { user, register: registerAccount, loginWithGoogle, status } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  useEffect(() => {
    if (status === "authenticated" && user) {
      router.replace(resolvePostLoginPath(nextPath, user.role));
      router.refresh();
    }
  }, [status, user, nextPath, router]);

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);

    try {
      const nextUser = await registerAccount(values);
      router.push(resolvePostLoginPath(nextPath, nextUser.role));
      router.refresh();
    } catch (error) {
      setServerError(
        error instanceof ApiError
          ? error.message
          : "Unable to create your account right now. Please try again.",
      );
    }
  }

  async function handleGoogleCredential(idToken: string) {
    const nextUser = await loginWithGoogle(idToken);
    router.push(resolvePostLoginPath(nextPath, nextUser.role));
    router.refresh();
  }

  const loginHref =
    nextPath !== "/" ? `/login?next=${encodeURIComponent(nextPath)}` : "/login";

  return (
    <div>
      <GoogleLoginButton onCredential={handleGoogleCredential} />

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-semibold text-slate-400">or register with email</span>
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
          <label htmlFor="register-name" className="label-field">
            Full name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Your name"
            className="input-field"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "register-name-error" : undefined}
            disabled={isSubmitting}
            {...register("name")}
          />
          {errors.name ? (
            <p id="register-name-error" className="field-error">
              {errors.name.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-email" className="label-field">
            Email address
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="input-field"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            disabled={isSubmitting}
            {...register("email")}
          />
          {errors.email ? (
            <p id="register-email-error" className="field-error">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="register-password" className="label-field">
            Password
          </label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="input-field"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "register-password-error" : "register-password-help"
            }
            disabled={isSubmitting}
            {...register("password")}
          />
          {errors.password ? (
            <p id="register-password-error" className="field-error">
              {errors.password.message}
            </p>
          ) : (
            <p id="register-password-help" className="mt-1.5 text-xs text-slate-500">
              Use 8–128 characters.
            </p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? (
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          )}
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href={loginHref} className="font-bold text-emerald-800 hover:text-emerald-600">
          Sign in
        </Link>
      </p>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { ApiError } from "@/lib/api";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityServices {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: {
          theme: string;
          size: string;
          text: string;
          shape: string;
          width: number;
          logo_alignment: string;
        },
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentityServices;
  }
}

const SCRIPT_ID = "turfbook-google-identity";

function loadGoogleScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;

    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Google sign-in could not be loaded.")),
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google sign-in could not be loaded."));
    document.head.appendChild(script);
  });
}

interface GoogleLoginButtonProps {
  onCredential: (idToken: string) => Promise<void>;
}

export function GoogleLoginButton({ onCredential }: GoogleLoginButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const [exchanging, setExchanging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!clientId) {
      return;
    }

    let active = true;

    async function setup() {
      try {
        await loadGoogleScript();

        if (!active || !window.google || !containerRef.current) {
          return;
        }

        window.google.accounts.id.initialize({
          client_id: clientId as string,
          callback: (response) => {
            if (!response.credential) {
              setError("Google did not return a sign-in credential. Please try again.");
              return;
            }

            setExchanging(true);
            setError(null);
            callbackRef
              .current(response.credential)
              .catch((caughtError: unknown) => {
                setError(
                  caughtError instanceof ApiError
                    ? caughtError.message
                    : "Google sign-in failed. Please try again.",
                );
              })
              .finally(() => {
                setExchanging(false);
              });
          },
        });

        containerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(containerRef.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "pill",
          width: 320,
          logo_alignment: "left",
        });
      } catch (caughtError) {
        if (active) {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : "Google sign-in is unavailable right now.",
          );
        }
      }
    }

    void setup();

    return () => {
      active = false;
    };
  }, [clientId]);

  if (!clientId) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs leading-5 text-slate-500">
        Google sign-in is not configured for this environment.
      </div>
    );
  }

  return (
    <div>
      <div className="relative flex min-h-11 justify-center">
        <div ref={containerRef} aria-label="Continue with Google" />
        {exchanging ? (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-full bg-white/90 text-sm font-semibold text-slate-600">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            Signing in with Google…
          </div>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-center text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

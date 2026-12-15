import { Suspense } from "react";
import { login, signup } from "./actions";
import { Wordmark, inputClass, labelClass, outlineButton, primaryButton } from "@/app/components/ui";

async function ErrorMessage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="mb-4 rounded-xl bg-expired-tint px-4 py-3 text-sm font-medium text-expired-ink">
      {error}
    </p>
  );
}

type Props = {
  searchParams: Promise<{ error?: string }>;
};

export default function LoginPage({ searchParams }: Props) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="mb-1">
          <Wordmark className="text-[44px]" />
        </h1>
        <p className="mb-7 text-muted">Use the oldest food first.</p>

        <Suspense fallback={null}>
          <ErrorMessage searchParams={searchParams} />
        </Suspense>

        <form className="flex flex-col gap-4 rounded-[18px] bg-shelf p-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className={labelClass}>
              Email
            </label>
            <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className={labelClass}>
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={inputClass}
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button formAction={login} className={`${primaryButton} flex-1`}>
              Log in
            </button>
            <button formAction={signup} className={`${outlineButton} h-12 flex-1`}>
              Sign up
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

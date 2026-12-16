import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { LoginForm } from './LoginForm';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const nextPath = params.next || '/admin';

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5 py-10">
      <section className="w-full max-w-md rounded-xl border border-hairline bg-surface p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white">
            BS
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-ink">Bohra Sphere</div>
            <div className="text-xs font-medium text-muted">
              Dawat Operations & Governance
            </div>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Administrator Sign In
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Restricted to authorized community administrators. Every session and configuration
            change is recorded in the audit log.
          </p>
        </div>

        <LoginForm nextPath={nextPath} initialError={params.error} />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={16} className="text-slate-500" />
            <span>Seed: admin@bohrasphere.com</span>
          </span>
          <Link href="/" className="font-medium text-ink hover:underline">
            Public Site
          </Link>
        </div>
      </section>
    </main>
  );
}

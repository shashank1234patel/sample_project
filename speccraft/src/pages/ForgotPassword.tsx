import { CheckCircle2 } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#1E293B]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-6 py-14">
        <div className="sc-animate-rise rounded-3xl border border-[#EBEAE6] bg-white p-8 shadow-[0_8px_30px_rgba(9,25,47,0.04)] dark:border-slate-600/80 dark:bg-[#2A374C]">
          {submitted ? (
            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E5F6E9] text-[#2B7A3E] dark:bg-emerald-900/40 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h1 className="mt-4 text-xl font-bold text-[#09192F] dark:text-white">Reset simulated</h1>
              <p className="mt-2 text-sm text-[#5B6472] dark:text-slate-400">
                No emails are sent in demo mode. Sign in with <strong className="font-semibold text-[#09192F] dark:text-slate-100">{email}</strong> using any 6+ character password.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">
                Reset password
              </h1>
              <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
                Enter your email to continue.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                    Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                  />
                </div>
                {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
                >
                  Continue
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-[#5B6472] dark:text-slate-400">
                <Link to="/login" className="font-semibold text-[#09192F] hover:underline dark:text-amber-300">
                  Back to Login
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

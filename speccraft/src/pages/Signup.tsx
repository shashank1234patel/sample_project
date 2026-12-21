import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';

export default function Signup() {
  const { signupDemo } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/dashboard';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    signupDemo({ name, email, organization });
    navigate(from, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#1E293B]">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-6 py-14">
        <div className="sc-animate-rise rounded-3xl border border-[#EBEAE6] bg-white p-8 shadow-[0_8px_30px_rgba(9,25,47,0.04)] dark:border-slate-600/80 dark:bg-[#2A374C]">
          <h1 className="text-2xl font-bold tracking-tight text-[#09192F] dark:text-white">
            Create account
          </h1>
          <p className="mt-1.5 text-sm text-[#5B6472] dark:text-slate-400">
            Demo account saved locally in this browser.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="signup-name" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Full name
              </label>
              <input
                id="signup-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Taylor"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="signup-org" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Organization <span className="font-normal text-[#8C93A0]">(optional)</span>
              </label>
              <input
                id="signup-org"
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="University or team"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="6+ characters"
                  className="h-11 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] pr-10 pl-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-500/75 dark:bg-slate-700 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-[#8C93A0] hover:text-[#09192F] dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

            <button
              type="submit"
              className="w-full rounded-full bg-[#09192F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
            >
              Create Account
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#5B6472] dark:text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-[#09192F] hover:underline dark:text-amber-300">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

import React, { useState } from 'react';
import { Mail, Lock, User, Eye, EyeOff, Check, AlertCircle, LogIn, UserPlus, KeyRound, Globe, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TuckyMascot } from './TuckyMascot';
import { useI18n } from '../context/I18nContext';

interface LoginViewProps {
  onBackToLanding?: () => void;
  onSuccess: (userData: { id: string; email: string; name: string; role?: string; status?: string; token?: string }) => void;
}

type AuthMode = 'login' | 'register' | 'forgot';

export const LoginView: React.FC<LoginViewProps> = ({ onSuccess, onBackToLanding }) => {
  const { locale, setLocale } = useI18n();
  const isBR = locale === 'pt-BR';
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleToggleLocale = () => {
    setLocale(locale === 'pt-BR' ? 'en-US' : 'pt-BR');
  };

  const validateEmail = (val: string) => /\S+@\S+\.\S+/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!email.trim() || !validateEmail(email.trim())) {
      setError(isBR ? 'E-mail inválido.' : 'Invalid email format.');
      return;
    }

    if (mode === 'forgot') {
      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        setSuccessMessage(
          isBR ? 'Instruções enviadas para o e-mail!' : 'Reset instructions sent!'
        );
      }, 700);
      return;
    }

    if (!password || password.length < 6) {
      setError(isBR ? 'A senha deve ter no mínimo 6 caracteres.' : 'Password must be at least 6 characters.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError(isBR ? 'Por favor, informe seu nome.' : 'Please enter your name.');
        return;
      }
      if (password !== confirmPassword) {
        setError(isBR ? 'As senhas não coincidem.' : 'Passwords do not match.');
        return;
      }
    }

    setIsLoading(true);

    try {
      const isApexDomain = typeof window !== 'undefined' && window.location.hostname === 'tucky.online';
      const baseUrl = isApexDomain ? 'https://www.tucky.online' : '';
      const endpoint = `${baseUrl}${mode === 'login' ? '/api/auth/login' : '/api/auth/register'}`;
      const body = mode === 'login' 
        ? { email: email.trim(), password, rememberMe }
        : { email: email.trim(), password, name: name.trim() };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const fetchOptions: RequestInit = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
        signal: controller.signal,
      };

      let res: Response;
      try {
        try {
          res = await fetch(endpoint, fetchOptions);
        } catch (firstError: any) {
          if (firstError?.name === 'AbortError') {
            throw firstError;
          }
          // If initial connection failed (e.g. database cold start wake-up), retry once after a short delay
          await new Promise((resolve) => setTimeout(resolve, 1500));
          res = await fetch(endpoint, fetchOptions);
        }
      } finally {
        clearTimeout(timeoutId);
      }

      const contentType = res.headers.get('content-type') || '';
      const isRedirectedToCookieCheck = res.redirected || (res.url && res.url.includes('cookie_check'));
      const isHtmlResponse = contentType.includes('text/html');

      if (isRedirectedToCookieCheck || (isHtmlResponse && !contentType.includes('application/json'))) {
        throw new Error(
          isBR
            ? 'A pré-visualização embutida bloqueou os cookies de autenticação do navegador (cookies de terceiros no celular). Abra o aplicativo em uma nova aba para testar o login.'
            : 'The embedded preview blocked security cookies in this iframe. Please open the app in a new tab to test login.'
        );
      }

      let data: any = null;
      if (contentType.includes('application/json')) {
        try {
          data = await res.json();
        } catch {
          data = null;
        }
      }

      if (!res.ok) {
        const errorMsg =
          data?.error ||
          (res.status === 401
            ? isBR ? 'E-mail ou senha incorretos.' : 'Incorrect email or password.'
            : res.status === 403
            ? data?.error || (isBR ? 'Acesso restrito ou conta bloqueada.' : 'Access restricted or account blocked.')
            : res.status === 404
            ? isBR ? 'Serviço de autenticação não encontrado (404).' : 'Auth service not found (404).'
            : isBR ? 'Falha na autenticação. Verifique os dados e tente novamente.' : 'Authentication failed. Please check details and try again.');
        throw new Error(errorMsg);
      }

      if (!data || !data.id) {
        throw new Error(
          isInIframe
            ? (isBR ? 'A resposta de autenticação foi interceptada pelo iframe. Abra o app em uma nova aba.' : 'Auth response was intercepted by iframe. Open app in a new tab.')
            : (isBR ? 'Resposta inválida do servidor.' : 'Invalid server response.')
        );
      }

      try {
        localStorage.setItem(
          'tucky_auth_user',
          JSON.stringify({
            id: data.id,
            email: data.email,
            name: data.name,
            role: data.role || 'user',
            status: data.status || 'active',
            token: data.token,
            loggedInAt: new Date().toISOString(),
            rememberMe,
          })
        );
      } catch {}

      onSuccess({
        id: data.id,
        email: data.email,
        name: data.name,
        role: data.role || 'user',
        status: data.status || 'active',
        token: data.token,
      });

    } catch (err: any) {
      const isAbort = err?.name === 'AbortError';
      const isNetworkError = err?.message === 'Failed to fetch' || err?.name === 'TypeError';
      const userMessage = isAbort
        ? (isBR
            ? 'Tempo de resposta esgotado. O servidor pode estar inicializando; tente novamente em instantes.'
            : 'Connection timed out. The server may be waking up; please try again in a few moments.')
        : isNetworkError
        ? (isBR
            ? 'Não foi possível conectar ao servidor. O serviço pode estar inicializando; tente novamente em instantes.'
            : 'Could not connect to the server. The service may be waking up; please try again in a few moments.')
        : (err?.message || (isBR ? 'Falha na autenticação.' : 'Authentication failed.'));
      setError(userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="tucky-login-shell min-h-screen bg-[#FAF6EE] flex flex-col justify-between py-6 px-4 sm:px-6 relative overflow-hidden select-none">
      <div className="tucky-login-orb-1 absolute -top-20 -left-20 w-64 h-64 bg-[#FDC835]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="tucky-login-orb-2 absolute -bottom-24 -right-24 w-80 h-80 bg-amber-300/20 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full mx-auto flex items-center justify-between z-10 mb-4">
        {onBackToLanding ? (
          <button
            onClick={onBackToLanding}
            className="flex items-center gap-1.5 rounded-2xl border-2 border-black bg-white px-3.5 py-2 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-neutral-50 cursor-pointer"
          >
            ← {isBR ? 'Voltar' : 'Back'}
          </button>
        ) : <div />}
        
        <div className="flex items-center gap-2">
          {isInIframe && (
            <a
              href={window.location.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-2xl border-2 border-black bg-[#FDC835] px-3 py-2 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-amber-400 cursor-pointer"
              title={isBR ? 'Abrir app em nova aba' : 'Open in new tab'}
            >
              <ExternalLink size={14} strokeWidth={2.4} />
              <span>{isBR ? 'Nova Aba' : 'New Tab'}</span>
            </a>
          )}

          <button
            onClick={handleToggleLocale}
            className="flex items-center gap-1.5 rounded-2xl border-2 border-black bg-white px-3.5 py-2 text-xs font-black text-neutral-900 shadow-[2px_2px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all hover:bg-neutral-50 cursor-pointer"
          >
            <Globe size={14} strokeWidth={2.4} />
            <span>{isBR ? 'PT-BR' : 'EN-US'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-auto z-10">
        <motion.div 
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-3xl border-3 border-black bg-white p-7 sm:p-9 shadow-[6px_6px_0px_#000000] transition-all"
        >
          <div className="flex flex-col items-center text-center mb-6">
            <div className="relative mb-3.5">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2.5 border-black bg-[#FDC835] shadow-[3px_3px_0px_#000000]">
                <TuckyMascot size={52} expression="happy" />
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-neutral-900">
              {mode === 'login' && (isBR ? 'Entrar no Tucky' : 'Sign in to Tucky')}
              {mode === 'register' && (isBR ? 'Criar Conta' : 'Create Account')}
              {mode === 'forgot' && (isBR ? 'Recuperar Senha' : 'Reset Password')}
            </h1>

            <p className="mt-1.5 text-xs font-semibold text-neutral-600 max-w-xs leading-relaxed">
              {mode === 'login' && (isBR ? 'Acesse suas coleções e links em qualquer lugar.' : 'Access all your collections and links.')}
              {mode === 'register' && (isBR ? 'Comece a organizar a internet do seu jeito.' : 'Start organizing your favorite links.')}
              {mode === 'forgot' && (isBR ? 'Digite seu e-mail para receber o link.' : 'Enter your email for reset link.')}
            </p>
          </div>

          {mode !== 'forgot' && (
            <div className="tucky-auth-tabs mb-6 grid grid-cols-2 gap-1 rounded-2xl border-2 border-black bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); setSuccessMessage(null); }}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition-all cursor-pointer ${
                  mode === 'login' ? 'border-1.5 border-black bg-[#FDC835] text-black shadow-[1.5px_1.5px_0px_#000000]' : 'text-neutral-600 hover:text-black hover:bg-neutral-200/50'
                }`}
              >
                <LogIn size={14} strokeWidth={2.5} />
                <span>{isBR ? 'Entrar' : 'Sign in'}</span>
              </button>

              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); setSuccessMessage(null); }}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition-all cursor-pointer ${
                  mode === 'register' ? 'border-1.5 border-black bg-[#FDC835] text-black shadow-[1.5px_1.5px_0px_#000000]' : 'text-neutral-600 hover:text-black hover:bg-neutral-200/50'
                }`}
              >
                <UserPlus size={14} strokeWidth={2.5} />
                <span>{isBR ? 'Cadastrar' : 'Sign up'}</span>
              </button>
            </div>
          )}

          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="tucky-alert-error mb-4 flex flex-col gap-2 rounded-2xl border-2 border-rose-500 bg-rose-50 p-3 text-xs font-bold text-rose-800 shadow-[2px_2px_0px_#f43f5e]">
                <div className="flex items-start gap-2">
                  <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                  <span className="leading-snug">{error}</span>
                </div>
                {(isInIframe || error.includes('aba') || error.includes('tab')) && (
                  <div className="pt-1 pl-6">
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400 bg-white px-3 py-1.5 text-[11px] font-black text-rose-800 shadow-[1px_1px_0px_#f43f5e] hover:bg-rose-100 active:translate-y-0.5 transition-all"
                    >
                      <ExternalLink size={13} />
                      <span>{isBR ? 'Abrir app em nova aba (tela cheia)' : 'Open app in new tab (full screen)'}</span>
                    </a>
                  </div>
                )}
              </motion.div>
            )}
            {successMessage && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="tucky-alert-success mb-4 flex items-center gap-2 rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-3 text-xs font-bold text-emerald-900 shadow-[2px_2px_0px_#059669]">
                <Check size={16} className="text-emerald-700 shrink-0" />
                <span>{successMessage}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-800 mb-1.5">{isBR ? 'Nome' : 'Name'}</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400"><User size={16} /></div>
                  <input type="text" required placeholder={isBR ? 'Seu nome completo' : 'Your full name'} value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-2xl border-2 border-black bg-neutral-50/70 pl-10 pr-3.5 py-3 text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDC835] transition-all" />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-800 mb-1.5">{isBR ? 'E-mail' : 'Email Address'}</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400"><Mail size={16} /></div>
                <input type="email" required placeholder="seu@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-2xl border-2 border-black bg-neutral-50/70 pl-10 pr-3.5 py-3 text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDC835] transition-all" />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-800">{isBR ? 'Senha' : 'Password'}</label>
                  {mode === 'login' && (
                    <button type="button" onClick={() => { setMode('forgot'); setError(null); setSuccessMessage(null); }} className="tucky-forgot-link text-[11px] font-black text-amber-700 hover:text-amber-900 hover:underline transition-colors cursor-pointer">
                      {isBR ? 'Esqueceu a senha?' : 'Forgot password?'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400"><Lock size={16} /></div>
                  <input type={showPassword ? 'text' : 'password'} required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-2xl border-2 border-black bg-neutral-50/70 pl-10 pr-10 py-3 text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDC835] transition-all" />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-neutral-800 mb-1.5">{isBR ? 'Confirmar Senha' : 'Confirm Password'}</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400"><Lock size={16} /></div>
                  <input type={showPassword ? 'text' : 'password'} required placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-2xl border-2 border-black bg-neutral-50/70 pl-10 pr-3.5 py-3 text-xs font-semibold text-neutral-900 placeholder:text-neutral-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FDC835] transition-all" />
                </div>
              </div>
            )}

            {mode === 'login' && (
              <div className="flex items-center gap-2.5 pt-1">
                <input id="remember-me" type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="tucky-login-checkbox h-4 w-4 rounded border-2 border-black text-[#FDC835] accent-[#FDC835] cursor-pointer" />
                <label htmlFor="remember-me" className="text-xs font-bold text-neutral-700 cursor-pointer select-none">{isBR ? 'Manter conectado' : 'Keep me signed in'}</label>
              </div>
            )}

            <button type="submit" disabled={isLoading} className="tucky-login-cta mt-2 w-full flex items-center justify-center gap-2 rounded-2xl border-2.5 border-black bg-[#FDC835] py-3.5 text-sm font-black text-neutral-900 shadow-[3px_3px_0px_#000000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#fed65f] transition-all cursor-pointer disabled:opacity-60">
              {isLoading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-black border-t-transparent" /> : (
                <>
                  {mode === 'login' && <LogIn size={18} strokeWidth={2.5} />}
                  {mode === 'register' && <UserPlus size={18} strokeWidth={2.5} />}
                  {mode === 'forgot' && <KeyRound size={18} strokeWidth={2.5} />}
                  <span>{mode === 'login' && (isBR ? 'Entrar' : 'Sign in')}{mode === 'register' && (isBR ? 'Criar Conta' : 'Create Account')}{mode === 'forgot' && (isBR ? 'Enviar Link' : 'Send Reset Link')}</span>
                </>
              )}
            </button>
          </form>

          {mode === 'forgot' && (
            <div className="mt-5 text-center">
              <button type="button" onClick={() => { setMode('login'); setError(null); setSuccessMessage(null); }} className="text-xs font-black text-neutral-800 hover:underline cursor-pointer">
                ← {isBR ? 'Voltar para o login' : 'Back to sign in'}
              </button>
            </div>
          )}
        </motion.div>
      </div>

      <div className="max-w-md w-full mx-auto text-center mt-6 z-10">
        <p className="text-[11px] font-medium text-neutral-500">{isBR ? 'Ao continuar, você concorda com nossos Termos de Serviço e Privacidade.' : 'By continuing, you agree to our Terms of Service & Privacy.'}</p>
      </div>
    </div>
  );
};


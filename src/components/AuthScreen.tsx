import { useState, type FormEvent } from 'react';
import { BookOpen, Eye, EyeOff, LogIn, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      setError('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    if (password.length < 6) {
      setError('Mật khẩu phải có ít nhất 6 ký tự.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const err = await signIn(email, password);
        if (err) setError(err);
      } else {
        const res = await signUp(email, password, displayName);
        if (res.error) {
          setError(res.error);
        } else if (res.needsEmailConfirmation) {
          setNotice(
            'Đăng ký thành công! Vui lòng mở email để xác nhận tài khoản rồi quay lại đăng nhập.'
          );
          setMode('login');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-50 via-indigo-50/40 to-rose-50/40 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-3xl shadow-xl shadow-stone-200/70 border border-stone-200/80 overflow-hidden">
        {/* Cột giới thiệu bên trái */}
        <div className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-900 text-white p-8 md:p-10 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 text-indigo-100 text-xs font-semibold mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              Supabase Auth · Cloud Sync
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">HanWord</h1>
                <p className="text-indigo-200 text-sm font-korean">한국어 스마트 단어장</p>
              </div>
            </div>
            <p className="text-indigo-100/90 text-sm leading-relaxed mt-4">
              Hệ thống học từ vựng tiếng Hàn cá nhân hóa với thuật toán lặp lại ngắt quãng (SRS),
              luyện nghe phát âm chuẩn Hàn Quốc và đồng bộ tiến độ trên Supabase.
            </p>
          </div>

          <div className="mt-8 space-y-3 text-sm text-indigo-100">
            <div className="flex items-start gap-3 bg-white/10 rounded-2xl p-3.5">
              <span className="font-korean font-bold text-base text-amber-300">가</span>
              <div>
                <p className="font-semibold text-white">Flashcard SRS thông minh</p>
                <p className="text-xs text-indigo-200">Tự động nhắc ôn đúng lúc sắp quên.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-white/10 rounded-2xl p-3.5">
              <span className="font-korean font-bold text-base text-emerald-300">한</span>
              <div>
                <p className="font-semibold text-white">Quiz &amp; Luyện gõ Hangul</p>
                <p className="text-xs text-indigo-200">Trắc nghiệm nghe - đọc và gõ từ theo nghĩa.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Form Đăng nhập / Đăng ký */}
        <div className="p-8 md:p-10 flex flex-col justify-center">
          <div className="flex gap-2 p-1 bg-stone-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${
                mode === 'login'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${
                mode === 'register'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Đăng ký mới
            </button>
          </div>

          <h2 className="text-xl font-bold text-stone-900">
            {mode === 'login' ? 'Chào mừng quay lại!' : 'Tạo tài khoản học tập'}
          </h2>
          <p className="text-sm text-stone-500 mt-1 mb-6">
            {mode === 'login'
              ? 'Đăng nhập để tiếp tục bộ từ vựng tiếng Hàn của bạn.'
              : 'Dữ liệu học tập sẽ được lưu bảo mật riêng cho tài khoản của bạn.'}
          </p>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {notice && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-sm">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ví dụ: Minh Thư"
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Mật khẩu</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600"
                  aria-label="Hiện/ẩn mật khẩu"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 px-4 text-sm transition cursor-pointer"
            >
              {mode === 'login' ? (
                <>
                  <LogIn className="w-4 h-4" />
                  {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  {submitting ? 'Đang tạo tài khoản...' : 'Tạo tài khoản'}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

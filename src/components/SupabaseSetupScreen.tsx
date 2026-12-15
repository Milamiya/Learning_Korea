import { CheckCircle2, Database, KeyRound, Terminal } from 'lucide-react';

export function SupabaseSetupScreen() {
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white rounded-3xl border border-stone-200 shadow-lg p-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold mb-4">
          <Database className="w-3.5 h-3.5" />
          Cần kết nối Supabase để bật Đăng nhập &amp; Lưu dữ liệu
        </div>

        <h1 className="text-2xl font-bold text-stone-900">
          Thiết lập Supabase cho HanWord
        </h1>
        <p className="text-sm text-stone-600 mt-2">
          Ứng dụng chưa tìm thấy <code className="px-1.5 py-0.5 bg-stone-100 rounded">VITE_SUPABASE_URL</code> và{' '}
          <code className="px-1.5 py-0.5 bg-stone-100 rounded">VITE_SUPABASE_ANON_KEY</code> trong file{' '}
          <code className="px-1.5 py-0.5 bg-stone-100 rounded">.env</code>. Thực hiện 3 bước sau:
        </p>

        <ol className="mt-6 space-y-4 text-sm text-stone-700">
          <li className="flex gap-3 p-4 rounded-2xl bg-stone-50 border border-stone-200/80">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div>
              <p className="font-semibold text-stone-900">Tạo bảng &amp; RLS trên Supabase</p>
              <p className="text-stone-600 mt-1">
                Mở <strong>Supabase Dashboard &rarr; SQL Editor &rarr; New Query</strong>, dán toàn bộ nội dung file{' '}
                <code className="px-1.5 py-0.5 bg-stone-200/70 rounded">supabase/schema.sql</code> và nhấn <strong>Run</strong>.
              </p>
            </div>
          </li>

          <li className="flex gap-3 p-4 rounded-2xl bg-stone-50 border border-stone-200/80">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <div className="w-full">
              <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-indigo-600" />
                Tạo file <code className="px-1.5 py-0.5 bg-stone-200/70 rounded">.env</code> ở thư mục gốc
              </p>
              <p className="text-stone-600 mt-1">
                Lấy Project URL và Anon Public Key trong <strong>Project Settings &rarr; API</strong>:
              </p>
              <pre className="mt-2 p-3 rounded-xl bg-stone-900 text-stone-100 text-xs overflow-x-auto">
{`VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key`}
              </pre>
            </div>
          </li>

          <li className="flex gap-3 p-4 rounded-2xl bg-stone-50 border border-stone-200/80">
            <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <div>
              <p className="font-semibold text-stone-900 flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-indigo-600" />
                Khởi động lại server phát triển
              </p>
              <p className="text-stone-600 mt-1">
                Chạy lại <code className="px-1.5 py-0.5 bg-stone-200/70 rounded">npm run dev</code> để Vite nạp biến môi trường mới.
              </p>
            </div>
          </li>
        </ol>

        <div className="mt-6 flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Mẹo: Nếu muốn đăng ký và vào học ngay không cần bấm link xác nhận email, hãy tắt{' '}
            <strong>Confirm email</strong> trong Supabase Auth &rarr; Providers &rarr; Email.
          </span>
        </div>
      </div>
    </div>
  );
}

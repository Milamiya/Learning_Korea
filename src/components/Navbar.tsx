import {
  BookOpen,
  Flame,
  GitFork,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Library,
  LogOut,
  UserCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { AppView } from '../types/vocab';

interface NavbarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  dueCount: number;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'quiz', label: 'Quiz & Luyện gõ', icon: GraduationCap },
  { id: 'hanja-map', label: 'Sơ đồ Hán-Hàn', icon: GitFork },
  { id: 'library', label: 'Kho từ vựng', icon: Library },
];

export function Navbar({ activeView, onChangeView, dueCount }: NavbarProps) {
  const { profile, user, signOut } = useAuth();
  const displayName = profile?.display_name || user?.email?.split('@')[0] || 'Học viên';

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onChangeView('dashboard')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-stone-900 tracking-tight block leading-none">
              HanWord
            </span>
            <span className="text-[11px] text-stone-500 font-korean">한국어 단어장</span>
          </div>
        </button>

        {/* Điều hướng desktop */}
        <nav className="hidden md:flex items-center gap-1 bg-stone-100/80 p-1 rounded-xl">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.id === 'flashcards' && dueCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 text-[11px] font-bold rounded-full bg-rose-100 text-rose-700">
                    {dueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Thông tin tài khoản & Đăng xuất */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-semibold">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>{profile?.streak_count ?? 0} ngày</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-medium">
            <UserCircle2 className="w-4 h-4 text-stone-500" />
            <span className="max-w-[130px] truncate">{displayName}</span>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-stone-700 text-xs font-semibold transition cursor-pointer"
            title="Đăng xuất khỏi tài khoản"
          >
            <LogOut className="w-4 h-4" />
            <span>Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Điều hướng mobile */}
      <nav className="md:hidden border-t border-stone-100 px-2 py-1.5 flex items-center justify-around bg-white">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition ${
                active ? 'text-indigo-700 bg-indigo-50/70' : 'text-stone-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.id === 'flashcards' && dueCount > 0 && (
                <span className="absolute -top-0.5 right-1 px-1.5 text-[10px] font-bold rounded-full bg-rose-500 text-white">
                  {dueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

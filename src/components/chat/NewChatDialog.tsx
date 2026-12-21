'use client';

// ============================================================
// NewChatDialog — بدء محادثة خاصة مع أي طالب في المنصة
// بحث بالاسم + اقتراحات من زملاء دوراتك
// ============================================================

import { useEffect, useRef, useState } from 'react';
import { Search, X, Loader2, UserRound } from 'lucide-react';
import { searchChatUsers, getClassmates } from '@/actions/chat-hub';
import type { ChatUserDTO } from '@/types/chat';
import { ChatAvatar } from './ChatAvatar';

interface NewChatDialogProps {
  onClose: () => void;
  onPick: (user: ChatUserDTO) => void;
}

export function NewChatDialog({ onClose, onPick }: NewChatDialogProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ChatUserDTO[]>([]);
  const [classmates, setClassmates] = useState<ChatUserDTO[]>([]);
  const [searching, setSearching] = useState(false);
  const [loadingMates, setLoadingMates] = useState(true);
  const reqIdRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    getClassmates()
      .then(setClassmates)
      .finally(() => setLoadingMates(false));
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  // بحث مؤجَّل (Debounce) مع تجاهل الردود المتأخرة
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const id = ++reqIdRef.current;
    const t = setTimeout(async () => {
      const data = await searchChatUsers(q);
      if (id === reqIdRef.current) {
        setResults(data);
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const showingSearch = query.trim().length >= 2;
  const list = showingSearch ? results : classmates;

  return (
    <div className="fixed inset-0 z-[600] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="محادثة جديدة">
      <button type="button" aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div className="relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-[var(--radius-lg)] border border-glass-white-15 bg-[var(--color-bg-secondary)] shadow-2xl sm:max-w-md sm:rounded-[var(--radius-lg)]">
        <div className="flex items-center gap-2 border-b border-glass-white-10 px-4 py-3">
          <p className="flex-1 text-base font-bold text-text-primary">محادثة جديدة</p>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-muted hover:bg-glass-white-8 hover:text-text-primary"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative border-b border-glass-white-10 p-3">
          <Search size={16} className="pointer-events-none absolute start-6 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث باسم الطالب..."
            className="h-11 w-full rounded-full border border-glass-white-15 bg-[var(--color-bg-default)] ps-10 pe-4 text-base text-text-primary placeholder-text-muted focus:border-accent focus:outline-none focus:ring-[3px] focus:ring-accent/20 sm:text-sm"
          />
        </div>

        <div className="min-h-[200px] flex-1 overflow-y-auto thin-scrollbar">
          {!showingSearch && classmates.length > 0 && (
            <p className="px-4 pb-1 pt-3 text-[11px] font-bold text-text-muted">زملاؤك في الدورات</p>
          )}

          {(searching || (!showingSearch && loadingMates)) && (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-text-secondary">
              <Loader2 size={15} className="animate-spin" /> جاري البحث...
            </p>
          )}

          {!searching && !(loadingMates && !showingSearch) && list.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
                <UserRound size={22} className="text-accent-text" />
              </span>
              <p className="text-sm text-text-secondary">
                {showingSearch ? 'لا يوجد طالب بهذا الاسم' : 'اكتب اسم الطالب (حرفان على الأقل) للبحث عنه'}
              </p>
            </div>
          )}

          {!searching && (
            <ul className="divide-y divide-glass-white-10">
              {list.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => onPick(u)}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-start transition-colors hover:bg-glass-white-6"
                  >
                    <ChatAvatar name={u.name} src={u.avatar} size={40} online={u.online} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-text-primary">{u.name}</span>
                      <span className="block text-[11px] text-text-muted">{u.online ? 'متصل الآن' : 'طالب'}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

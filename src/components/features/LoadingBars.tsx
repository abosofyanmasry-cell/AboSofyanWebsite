const BAR_DELAYS = [0, 0.1, 0.2, 0.3, 0.4];

/** أنيميشن تحميل بسيط (أعمدة متحركة) يُستخدم أثناء جلب بيانات الرسوم البيانية. */
export function LoadingBars({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16">
      <div className="flex items-end gap-1.5 h-10">
        {BAR_DELAYS.map((delay) => (
          <div
            key={delay}
            className="w-3 rounded-full"
            style={{
              animation: `admin-loading-bar 1s ease ${delay}s infinite`,
              background: 'linear-gradient(to top, var(--color-accent, #06b6d4), #7c3aed)',
            }}
          />
        ))}
      </div>
      {label && <p className="text-text-muted text-xs">{label}</p>}
      <style>{`
        @keyframes admin-loading-bar {
          0%, 100% { height: 12px; }
          50% { height: 32px; }
        }
      `}</style>
    </div>
  );
}

'use client';

import { Download, FileText, FileArchive, FileImage, FileSpreadsheet, FolderOpen } from 'lucide-react';

type Resource = { title: string; url: string };

function iconFor(ext: string) {
  if (/^(zip|rar|7z)$/i.test(ext)) return FileArchive;
  if (/^(png|jpe?g|webp|gif)$/i.test(ext)) return FileImage;
  if (/^(xlsx?|csv)$/i.test(ext)) return FileSpreadsheet;
  return FileText;
}

/** تبويب «الموارد»: ملفات وروابط تحميل الدرس */
export function LessonResources({ resources }: { resources: Resource[] }) {
  if (!resources || resources.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full bg-glass-white-6 text-text-muted">
          <FolderOpen className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="text-sm font-semibold text-text-secondary">لا توجد ملفات مرفقة بهذا الدرس</p>
      </div>
    );
  }

  return (
    <ul className="grid gap-2 p-4 sm:grid-cols-2 sm:p-6">
      {resources.map((res, i) => {
        const extMatch = res.url.match(/\.(pdf|docx?|xlsx?|pptx?|zip|png|jpe?g|webp)(?:\?|$)/i);
        const ext = extMatch ? extMatch[1] : '';
        const title = res.title || 'ملف مرفق';
        const downloadName =
          ext && !title.toLowerCase().endsWith(`.${ext.toLowerCase()}`) ? `${title}.${ext}` : title;
        const Icon = iconFor(ext);
        return (
          <li key={i}>
            <a
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              download={downloadName}
              className="group flex items-center gap-3 rounded-[var(--radius-md)] border border-glass-white-10 bg-[var(--color-bg-default)] p-3 transition-colors hover:border-[var(--accent-line)] hover:bg-[var(--accent-soft)]"
            >
              <span className="icon-tile h-10 w-10 shrink-0">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm font-bold text-text-primary">{title}</b>
                {ext && <small className="text-[11px] font-semibold uppercase text-text-muted">{ext}</small>}
              </span>
              <Download className="h-4 w-4 shrink-0 text-text-muted group-hover:text-accent-text" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

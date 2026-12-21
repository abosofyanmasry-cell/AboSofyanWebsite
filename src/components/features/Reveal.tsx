'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface RevealProps {
  children: React.ReactNode;
  /** تأخير الظهور بالثواني (للتتابع بين العناصر) */
  delay?: number;
  /** المسافة الرأسية التي يبدأ منها العنصر */
  y?: number;
  className?: string;
}

/** يُظهر المحتوى بحركة ناعمة عند الوصول إليه بالتمرير، ويحترم تفضيل تقليل الحركة. */
function Reveal({ children, delay = 0, y = 28, className }: RevealProps) {
  const reduce = useReducedMotion();

  if (reduce) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export { Reveal };

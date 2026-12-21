'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Briefcase, Wrench, Users, Store, Compass, Lightbulb, Rocket, Globe, Flag } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface JourneyEntry {
  _id: string;
  year: string;
  title: string;
  description: string;
}

const ICONS = [Briefcase, Wrench, Users, Store, Compass, Lightbulb, Rocket, Globe];

/** محطات الرحلة: خط وسطي يُرسم عند التمرير، وبطاقات متبادلة يمينًا ويسارًا (عمود واحد على الجوال). */
export function JourneyTimeline({ entries }: { entries: JourneyEntry[] }) {
  const reduce = useReducedMotion();
  const last = entries.length - 1;

  return (
    <div className="relative mx-auto max-w-5xl">
      {/* الخط الرئيسي */}
      <motion.div
        aria-hidden
        className="jt-line"
        initial={reduce ? false : { scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
      />

      <ol className="relative space-y-8 md:space-y-12">
        {entries.map((e, i) => {
          const Icon = i === last ? Flag : ICONS[i % ICONS.length];
          const isFinal = i === last;
          const cardOnStart = i % 2 === 0; // العمود الأول = اليمين في RTL

          return (
            <li key={e._id} className="relative grid grid-cols-[3.5rem_1fr] md:grid-cols-[1fr_5rem_1fr] items-start">
              {/* العقدة */}
              <motion.div
                className="relative z-10 flex justify-center md:col-start-2 md:row-start-1"
                initial={reduce ? false : { scale: 0, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ type: 'spring', stiffness: 220, damping: 16, delay: 0.1 }}
              >
                <span className={cn('jt-node', isFinal && 'is-final')}>
                  <Icon size={20} />
                  {isFinal && <span className="jt-node-ping" />}
                </span>
              </motion.div>

              {/* البطاقة */}
              <motion.article
                className={cn(
                  'jt-card min-w-0',
                  'md:row-start-1',
                  cardOnStart ? 'md:col-start-1 md:pl-6' : 'md:col-start-3 md:pr-6',
                  isFinal && 'is-final'
                )}
                initial={reduce ? false : { opacity: 0, x: cardOnStart ? 50 : -50, y: 16 }}
                whileInView={{ opacity: 1, x: 0, y: 0 }}
                viewport={{ once: true, margin: '-70px' }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="jt-card-inner group">
                  <span className="jt-step">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="jt-year">{e.year}</span>
                    {isFinal && <span className="jt-now">أحدث محطة</span>}
                  </div>
                  <h3 className="text-lg md:text-xl font-extrabold text-text-primary leading-snug">{e.title}</h3>
                  <p className="mt-2 text-sm md:text-[0.95rem] leading-loose text-text-secondary">{e.description}</p>
                </div>
              </motion.article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

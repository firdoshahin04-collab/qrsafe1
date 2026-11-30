'use client'

import { motion, useReducedMotion } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { WordReveal } from './scroll-fx'
import { EASE_OUT } from './reveal'

/**
 * Consistent, professional section header: editorial eyebrow with accent
 * rule, word-by-word title reveal and a soft subtitle. Centered by default.
 */
export function SectionHeading({
  eyebrow,
  icon: Icon,
  title,
  highlight,
  subtitle,
  align = 'center',
  className,
}: {
  eyebrow: string
  icon?: LucideIcon
  title: string
  /** Trailing words rendered in the solid brand accent. */
  highlight?: string
  subtitle?: string
  align?: 'center' | 'left'
  className?: string
}) {
  const reduce = useReducedMotion()
  const centered = align === 'center'

  return (
    <div
      className={cn(
        'relative flex flex-col gap-4',
        centered ? 'items-center text-center' : 'items-start text-left',
        className,
      )}
    >
      <motion.span
        initial={reduce ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-64px' }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-brand-strong"
      >
        <span aria-hidden="true" className="h-px w-8 bg-brand" />
        {Icon && <Icon className="size-3.5" aria-hidden="true" />}
        {eyebrow}
        <span aria-hidden="true" className={cn('h-px w-8 bg-brand', centered ? 'block' : 'hidden')} />
      </motion.span>

      <h2
        className={cn(
          'font-display max-w-3xl text-3xl font-semibold leading-[1.12] tracking-tight text-ink sm:text-4xl lg:text-[2.6rem]',
        )}
      >
        <WordReveal text={title} />
        {highlight && (
          <>
            {' '}
            <span className="text-brand-strong">
              <WordReveal text={highlight} delay={0.18} />
            </span>
          </>
        )}
      </h2>

      {subtitle && (
        <motion.p
          initial={reduce ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-64px' }}
          transition={{ duration: 0.55, delay: 0.22, ease: EASE_OUT }}
          className={cn('max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg', centered && 'mx-auto')}
        >
          {subtitle}
        </motion.p>
      )}
    </div>
  )
}

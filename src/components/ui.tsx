import type { ReactNode, InputHTMLAttributes, SelectHTMLAttributes } from 'react'

const cx = (...parts: Array<string | false | undefined>) => parts.filter(Boolean).join(' ')

export function Card({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cx('rounded-xl border border-ink-700 bg-ink-900', className)}>{children}</div>
  )
}

export function Button({
  children,
  onClick,
  variant = 'default',
  size = 'md',
  disabled,
  title,
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'default' | 'primary' | 'danger' | 'ghost'
  size?: 'sm' | 'md'
  disabled?: boolean
  title?: string
  type?: 'button' | 'submit'
}) {
  const variants = {
    default: 'bg-ink-800 hover:bg-ink-700 border-ink-600 text-ink-50',
    primary: 'bg-grass-500 hover:bg-grass-400 border-grass-400 text-ink-950 font-semibold',
    danger: 'bg-red-900/60 hover:bg-red-800 border-red-700 text-red-100',
    ghost: 'bg-transparent hover:bg-ink-800 border-transparent text-ink-200',
  }
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'inline-flex items-center gap-1.5 rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm',
        variants[variant],
      )}
    >
      {children}
    </button>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-xs font-medium tracking-wide text-ink-400 uppercase">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  )
}

const controlClass =
  'w-full rounded-lg border border-ink-600 bg-ink-850 px-3 py-1.5 text-sm text-ink-50 outline-none focus:border-grass-400'

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(controlClass, props.className)} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(controlClass, props.className)} />
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'good' | 'warn' | 'bad'
}) {
  const tones = {
    neutral: 'bg-ink-800 text-ink-200 border-ink-600',
    good: 'bg-grass-500/15 text-grass-400 border-grass-500/40',
    warn: 'bg-gold-400/15 text-gold-400 border-gold-400/40',
    bad: 'bg-red-500/15 text-red-300 border-red-500/40',
  }
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs',
        tones[tone],
      )}
    >
      {children}
    </span>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-ink-700 px-6 py-10 text-center">
      <p className="text-sm font-medium text-ink-200">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-400">{children}</div>}
    </div>
  )
}

export { cx }

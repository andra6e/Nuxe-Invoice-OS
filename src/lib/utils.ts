import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Iniciales para avatares: «Diego Andrade» → «DA», «ana@x.com» → «AN». */
export function initials(nameOrEmail: string | null | undefined): string {
  const value = (nameOrEmail ?? '').trim()
  if (!value) return '?'
  const base = value.includes('@') ? value.split('@')[0]! : value
  const parts = base.split(/[\s._-]+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0]![0]! + parts[1]![0]!).toUpperCase()
  return base.slice(0, 2).toUpperCase()
}

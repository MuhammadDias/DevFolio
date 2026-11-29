// lib/toast.ts
// Small adapter with a react-hot-toast style API (toast.success / error /
// loading / dismiss) on top of the app's own toast component
// (components/ui/toast.tsx, sonner). All dashboard notifications go through here.
import { toast as sonner } from 'sonner'
import { showToast } from '@/components/ui/toast'

type Options = { id?: string; duration?: number }
type Id = string | number

// Named toasts (e.g. 'upload') map to the sonner id they were shown with.
const named = new Map<string, Id>()

function show(variant: 'default' | 'success' | 'error' | 'warning', title: string, message: string, options: Options = {}) {
  if (options.id && named.has(options.id)) sonner.dismiss(named.get(options.id))
  const id = showToast({ title, message, variant, duration: options.duration })
  if (options.id) named.set(options.id, id)
  return id
}

const toast = {
  success: (message: string, options?: Options) => show('success', 'Berhasil', message, options),
  error: (message: string, options?: Options) => show('error', 'Gagal', message, { duration: 6000, ...options }),
  warning: (message: string, options?: Options) => show('warning', 'Perhatian', message, options),
  info: (message: string, options?: Options) => show('default', 'Info', message, options),
  loading: (message: string, options?: Options) => show('default', 'Memproses…', message, { duration: Infinity, ...options }),
  dismiss: (id?: string) => {
    if (id === undefined) return sonner.dismiss()
    sonner.dismiss(named.get(id) ?? id)
    named.delete(id)
  },
}

export default toast

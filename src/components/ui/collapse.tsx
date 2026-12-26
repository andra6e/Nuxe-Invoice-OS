'use client'

import { AnimatePresence, motion } from 'motion/react'
import * as React from 'react'
import { collapse } from '@/lib/motion'

/** Contenido plegable. Cerrado no existe en la página: treinta líneas cerradas no cuestan treinta formularios. */
export function Collapse({ open, id, children }: { open: boolean; id?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div id={id} {...collapse} className="overflow-hidden">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

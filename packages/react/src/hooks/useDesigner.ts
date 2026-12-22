import type { Registry } from '@formvk/designable-core'

import { useDesigner } from '../context'

export { useDesigner }

export const useWorkbench = () => useDesigner().workbench

export const useCursor = () => useDesigner().cursor

export const useScreen = () => useDesigner().screen

export const useRegistry = (): Registry => useDesigner().registry

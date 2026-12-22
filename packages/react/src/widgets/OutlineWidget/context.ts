import type { TreeNode } from '@formvk/designable-core'
import { createContextHook } from '@formvk/react'
import type { ReactNode } from 'react'

export interface IOutlineNodeContext {
  renderTitle?: (node: TreeNode) => ReactNode
  renderActions?: (node: TreeNode) => ReactNode
}

export const [OutlineNodeProvider, useOutlineNodeContext] = createContextHook<IOutlineNodeContext>('OutlineNode')

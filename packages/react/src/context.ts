import type { Engine, TreeNode, Workspace } from '@formvk/designable-core'
import { createContextHook } from '@formvk/react'

import type { IDesignerComponents, IDesignerContextValue } from './types'

export const [DesignerProvider, useDesignerContext] = createContextHook<IDesignerContextValue>('Designer')

export const [DesignerEngineProvider, useDesigner] = createContextHook<Engine>('DesignerEngine')

export const [WorkspaceProvider, useWorkspaceContext] = createContextHook<Workspace>('Workspace')

export const [TreeNodeProvider, useTreeNode] = createContextHook<TreeNode>('TreeNode')

export const [DesignerComponentsProvider, useComponents] = createContextHook<IDesignerComponents>('DesignerComponents')

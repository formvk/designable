import { createContextHook } from '@formvk/react'
import { useLayoutEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { useDesigner } from '../hooks'
import { SlotRegistry } from './SlotRegistry'
import type { IDesignerPipeline, IDesignerPlugin, IDesignerPluginContext, IDesignerSlotEntry } from './types'

export const [DesignerSlotRegistryProvider, useDesignerSlotRegistry] =
  createContextHook<SlotRegistry>('DesignerSlotRegistry')

export interface IDesignerPluginProviderProps {
  plugins?: IDesignerPlugin[]
  children?: ReactNode
}

/**
 * 插件宿主：创建命名槽位注册表，按插件顺序执行 setup 并托管释放。
 *
 * `plugins` 需保持引用稳定（模块级常量或 useMemo）。
 */
export const DesignerPluginProvider = (props: IDesignerPluginProviderProps) => {
  const engine = useDesigner()
  const [registry] = useState(() => new SlotRegistry())

  useLayoutEffect(() => {
    const disposers: Array<() => void> = []
    const slots: IDesignerPluginContext['slots'] = {
      subscribe: listener => registry.subscribe(listener),
      get: name => registry.get(name),
      register<P extends object>(name: string, entry: IDesignerSlotEntry<P>) {
        const dispose = registry.register(name, entry)
        disposers.push(dispose)
        return dispose
      },
    }
    const pipeline: IDesignerPipeline = {
      use(name, middleware, options) {
        const dispose = engine.pipeline.use(name, middleware, options)
        disposers.push(dispose)
        return dispose
      },
      run(name, context, terminal) {
        return engine.pipeline.run(name, context, terminal)
      },
      has(name) {
        return engine.pipeline.has(name)
      },
    }
    const cleanups = (props.plugins ?? []).map(plugin => plugin.setup({ engine, slots, pipeline }))
    return () => {
      cleanups.forEach(cleanup => {
        if (typeof cleanup === 'function') cleanup()
      })
      disposers.forEach(dispose => dispose())
    }
  }, [engine, registry, props.plugins])

  return <DesignerSlotRegistryProvider value={registry}>{props.children}</DesignerSlotRegistryProvider>
}

DesignerPluginProvider.displayName = 'DesignerPluginProvider'

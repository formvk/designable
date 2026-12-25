import { untracked } from '@formvk/reactive'
import { isArr } from '@formvk/shared'

import { mergeLocales } from './internals'
import { Engine, TreeNode } from './models'
import { DEFAULT_DRIVERS, DEFAULT_EFFECTS, DEFAULT_SHORTCUTS } from './presets'
import type {
  IEngineProps,
  IResourceCreator,
  IBehaviorCreator,
  IDesignerLocales,
  IResource,
  IBehavior,
  IBehaviorHost,
  IResourceHost,
  SourceType,
} from './types'

export const isBehaviorHost = (val: any): val is IBehaviorHost => val?.Behavior && isBehaviorList(val.Behavior)

export const isBehaviorList = (val: any): val is IBehavior[] => Array.isArray(val) && val.every(isBehavior)

export const isBehavior = (val: any): val is IBehavior =>
  val?.name || val?.selector || val?.extends || val?.designerProps || val?.designerLocales

export const isResourceHost = (val: any): val is IResourceHost => val?.Resource && isResourceList(val.Resource)

export const isResourceList = (val: any): val is IResource[] => Array.isArray(val) && val.every(isResource)

export const isResource = (val: any): val is IResource =>
  val?.node && !!val.node.isSourceNode && val.node instanceof TreeNode

export const createLocales = (...packages: IDesignerLocales[]) => {
  const results = {}
  packages.forEach(locales => {
    mergeLocales(results, locales)
  })
  return results
}

export const createBehavior = <P extends object = any>(
  ...behaviors: Array<IBehaviorCreator<P> | IBehaviorCreator<P>[]>
): IBehavior<P>[] => {
  return behaviors.reduce((buf: any[], behavior) => {
    if (isArr(behavior)) return buf.concat(createBehavior<P>(...behavior))
    const { selector } = behavior || {}
    if (!selector) return buf
    if (typeof selector === 'string') {
      behavior.selector = node => node.componentName === selector
    }
    return buf.concat(behavior)
  }, [])
}

export function createResource<P extends object = any>(
  type: SourceType | IResourceCreator<P>,
  ...sources: IResourceCreator<P>[]
): IResource<P>[] {
  let _type = 'Others'
  if (typeof type === 'object') {
    sources.unshift(type)
  } else {
    _type = type
  }
  return sources.reduce<IResource<P>[]>((buf, source) => {
    return buf.concat({
      ...source,
      type: _type,
      node: new TreeNode<P>({
        componentName: '$$ResourceNode$$',
        isSourceNode: true,
        children: source.elements || [],
        props: {} as P,
      }),
    } as IResource<P>)
  }, [])
}

export const createDesigner = (props: Partial<IEngineProps<Engine>> = {}) => {
  const drivers = props.drivers || []
  const effects = props.effects || []
  const shortcuts = props.shortcuts || []
  return untracked(
    () =>
      new Engine({
        ...props,
        effects: [...effects, ...DEFAULT_EFFECTS],
        drivers: [...drivers, ...DEFAULT_DRIVERS],
        shortcuts: [...shortcuts, ...DEFAULT_SHORTCUTS],
      })
  )
}

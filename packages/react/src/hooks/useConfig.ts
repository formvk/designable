import { useObserver } from '@formvk/reactive-react'

import { useComponents, useDesignerContext, useTreeNode } from '../context'
import { useDesigner } from './useDesigner'

export { useComponents, useDesignerContext, useTreeNode }

export const usePrefix = (after = ''): string => {
  const { prefixCls } = useDesignerContext()
  return after ? `${prefixCls}-${after}` : prefixCls
}

export const useTheme = () => useDesignerContext().theme

export const usePosition = () => useDesignerContext().position

export const useI18n = () => useDesignerContext().i18n

export const useLocale = () => {
  const i18n = useI18n()
  return useObserver(() => i18n.getLanguage())
}

/**
 * 获取翻译函数，语言切换时组件会自动重渲染。
 */
export const useText = () => {
  const i18n = useI18n()
  return useObserver(() => {
    i18n.getLanguage()
    return (token: string, defaultMessage?: string) => i18n.t(token, undefined, defaultMessage)
  })
}

export const useNodeIdProps = (node?: { id: string }) => {
  const designer = useDesigner()
  const target = useTreeNode(true)
  return {
    [designer.props.nodeIdAttrName]: node ? node.id : target?.id,
  }
}

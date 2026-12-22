import { ConfigProvider } from './ConfigProvider'
import { useDesignerContext } from './context'
import type { IDesignerLayoutProps } from './types'

/**
 * 布局容器。未包裹 ConfigProvider 时自动创建。
 */
export const Layout = (props: IDesignerLayoutProps) => {
  const context = useDesignerContext(true)
  if (!context) {
    return <ConfigProvider {...props} />
  }
  return <>{props.children}</>
}

Layout.displayName = 'Layout'

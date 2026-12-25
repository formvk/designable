import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react'

export interface IResizableWidthOptions {
  /** 可拖动边缘：left 表示拖左边缘，向右拖动变窄；right 表示拖右边缘，向右拖动变宽 */
  edge: 'left' | 'right'
  /** DOM 尚无法测量时的初始宽度兜底 */
  defaultWidth: number
  /** 未设置 CSS 变量时的最小/最大宽度兜底 */
  defaultMinWidth: number
  defaultMaxWidth: number
  /** 控制最小/最大宽度的 CSS 变量名，按顺序优先读取 */
  minWidthVars: string[]
  maxWidthVars: string[]
}

const parseLength = (value?: string | null): number | undefined => {
  if (!value) return
  const trimmed = value.trim()
  if (!trimmed) return
  const parsed = parseFloat(trimmed)
  if (!Number.isFinite(parsed) || parsed < 0) return
  return parsed
}

const getComputedStyleSafe = (element: HTMLElement) => {
  if (typeof window === 'undefined' || !window.getComputedStyle) return
  return window.getComputedStyle(element)
}

const readCssLength = (element: HTMLElement, names: string[]): number | undefined => {
  const computed = getComputedStyleSafe(element)
  if (computed) {
    for (const name of names) {
      const value = parseLength(computed.getPropertyValue(name))
      if (value !== undefined) return value
    }
  }
  let current: HTMLElement | null = element
  while (current) {
    for (const name of names) {
      const value = parseLength(current.style?.getPropertyValue(name))
      if (value !== undefined) return value
    }
    current = current.parentElement
  }
}

const resolveBounds = (element: HTMLElement, options: IResizableWidthOptions) => {
  const computed = getComputedStyleSafe(element)
  const minFromVar = readCssLength(element, options.minWidthVars)
  const maxFromVar = readCssLength(element, options.maxWidthVars)
  const minFromComputed = parseLength(computed?.minWidth) ?? parseLength(element.style.minWidth)
  const maxFromComputed = parseLength(computed?.maxWidth) ?? parseLength(element.style.maxWidth)
  const min =
    minFromVar ??
    (minFromComputed !== undefined && minFromComputed > 0 ? minFromComputed : undefined) ??
    options.defaultMinWidth
  const max = Math.max(
    min,
    maxFromVar ??
      (maxFromComputed !== undefined && maxFromComputed > 0 ? maxFromComputed : undefined) ??
      options.defaultMaxWidth
  )
  return { min, max }
}

const measureWidth = (element: HTMLElement, fallback: number) => {
  const inlineWidth = parseLength(element.style.width)
  if (inlineWidth !== undefined && inlineWidth > 0) return inlineWidth
  const rectWidth = element.getBoundingClientRect?.().width
  if (rectWidth && rectWidth > 0) return rectWidth
  const computedWidth = parseLength(getComputedStyleSafe(element)?.width)
  if (computedWidth !== undefined && computedWidth > 0) return computedWidth
  return fallback
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * 面板拖动改宽：从边缘拖动，按 CSS 变量读取最小/最大宽度并约束结果。
 */
export const useResizableWidth = (options: IResizableWidthOptions) => {
  const optionsRef = useRef(options)
  optionsRef.current = options
  const targetRef = useRef<HTMLDivElement | null>(null)
  const widthRef = useRef<number | undefined>(undefined)
  const cleanupRef = useRef<(() => void) | null>(null)
  const [width, setWidth] = useState<number>()
  const [resizing, setResizing] = useState(false)
  widthRef.current = width

  const stop = useCallback(() => {
    const cleanup = cleanupRef.current
    cleanupRef.current = null
    cleanup?.()
  }, [])

  useEffect(() => stop, [stop])

  const onResizeStart = useCallback((event: ReactMouseEvent<HTMLElement> | ReactPointerEvent<HTMLElement>) => {
    if (cleanupRef.current) return
    if (typeof event.button === 'number' && event.button !== 0) return
    const element = targetRef.current
    if (!element) return
    event.preventDefault()
    event.stopPropagation()

    const currentOptions = optionsRef.current
    const startX = event.clientX
    const startWidth = widthRef.current ?? measureWidth(element, currentOptions.defaultWidth)
    const { min, max } = resolveBounds(element, currentOptions)
    const previousCursor = document.body.style.cursor
    const previousUserSelect = document.body.style.userSelect

    document.body.style.cursor = 'ew-resize'
    document.body.style.userSelect = 'none'
    setResizing(true)

    const handleMove = (moveEvent: Event) => {
      let clientX: number | undefined
      if ('clientX' in moveEvent) {
        clientX = (moveEvent as MouseEvent).clientX
      } else if ('touches' in moveEvent) {
        const touchEvent = moveEvent as TouchEvent
        clientX = touchEvent.touches?.[0]?.clientX ?? touchEvent.changedTouches?.[0]?.clientX
      }
      if (clientX === undefined) return
      if (moveEvent.cancelable) moveEvent.preventDefault()
      const delta = currentOptions.edge === 'left' ? startX - clientX : clientX - startX
      const nextWidth = clamp(startWidth + delta, min, max)
      widthRef.current = nextWidth
      setWidth(nextWidth)
    }

    const handleEnd = () => {
      if (cleanupRef.current === cleanup) {
        cleanupRef.current = null
      }
      cleanup()
    }

    const cleanup = () => {
      document.removeEventListener('mousemove', handleMove)
      document.removeEventListener('mouseup', handleEnd)
      document.removeEventListener('pointermove', handleMove)
      document.removeEventListener('pointerup', handleEnd)
      document.removeEventListener('pointercancel', handleEnd)
      document.removeEventListener('touchmove', handleMove)
      document.removeEventListener('touchend', handleEnd)
      document.removeEventListener('touchcancel', handleEnd)
      document.body.style.cursor = previousCursor
      document.body.style.userSelect = previousUserSelect
      setResizing(false)
    }

    cleanupRef.current = cleanup
    document.addEventListener('mousemove', handleMove)
    document.addEventListener('mouseup', handleEnd)
    document.addEventListener('pointermove', handleMove)
    document.addEventListener('pointerup', handleEnd)
    document.addEventListener('pointercancel', handleEnd)
    document.addEventListener('touchmove', handleMove, { passive: false })
    document.addEventListener('touchend', handleEnd)
    document.addEventListener('touchcancel', handleEnd)
  }, [])

  return {
    targetRef,
    width,
    resizing,
    onResizeStart,
    style: width === undefined ? undefined : { width: `${width}px` },
  }
}

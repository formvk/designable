import type { IDesignerSlotEntry } from './types'

type AnyEntry = IDesignerSlotEntry<any>

/**
 * 命名槽位注册表。快照按槽位名缓存，保证 useSyncExternalStore 快照稳定。
 */
export class SlotRegistry {
  private groups = new Map<string, Map<string, AnyEntry>>()

  private snapshots = new Map<string, AnyEntry[]>()

  private listeners = new Set<() => void>()

  private emit() {
    this.snapshots.clear()
    this.listeners.forEach(listener => listener())
  }

  register<P extends object>(name: string, entry: IDesignerSlotEntry<P>) {
    const stored = entry as AnyEntry
    const group = this.groups.get(name) ?? new Map<string, AnyEntry>()
    this.groups.set(name, group)
    group.set(stored.id, stored)
    this.emit()
    return () => {
      if (group.get(stored.id) !== stored) return
      group.delete(stored.id)
      this.emit()
    }
  }

  get(name: string) {
    let snapshot = this.snapshots.get(name)
    if (!snapshot) {
      snapshot = [...(this.groups.get(name)?.values() ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      this.snapshots.set(name, snapshot)
    }
    return snapshot
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }
}

// Host action arguments and UI types. VPN state and rules are provider-owned.
import { MihomoError as VpnError } from './dependencies/mihomo-daemon/index.ts'
export type { IssueCode } from './dependencies/mihomo-daemon/index.ts'
export type { Snapshot, VpnPort, Provider, Node, Mode, GateState } from './dependencies/mihomo-daemon/modules/vpn-control/index.ts'
export type Issue = { code: import('./dependencies/mihomo-daemon/index.ts').IssueCode; message: string }
export type Context = { signal: AbortSignal }
export const GENERAL_GATE = 'GENERAL-GATE' as const
export const AI_GATE = 'AI-GATE' as const
export const AI_NODES = 'AI-NODES' as const
export type GateName = typeof GENERAL_GATE | typeof AI_GATE | typeof AI_NODES
export function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new VpnError('invalid', 'Некорректные параметры VPN')
  return value as Record<string, unknown>
}
export function text(value: unknown): string {
  if (typeof value !== 'string' || !value.length || value.length > 4096 || /[\u0000-\u001f\u007f]/u.test(value))
    throw new VpnError('invalid', 'Некорректное имя VPN')
  return value
}
export function noArgs(value: unknown) {
  if (value !== null) throw new VpnError('invalid', 'Эта операция не принимает параметры')
}

export function commandArg(value: unknown, key: string): unknown {
  const raw = record(value)
  if (Object.keys(raw).length !== 1 || !(key in raw))
    throw new VpnError('invalid', 'Некорректные параметры команды VPN')
  return raw[key]
}

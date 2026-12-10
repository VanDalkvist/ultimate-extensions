/** @jsxImportSource @solidjs/web */
import { Check, ChevronDown, LoaderCircle, Power, RefreshCw, Shield, Bot } from '@lucide/solid'
import { For, Show, createMemo, createSignal } from 'solid-js'
import { Button } from '@/components/ui/button.solid.tsx'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control.solid.tsx'
import { cn } from '@/sdk/solid'
import type { VpnReader } from './readers.solid.tsx'
import { SettingsAccess } from './settings.solid.tsx'
import { modeLabel } from './presentation.ts'

export function VpnPanel(props: { vpn: VpnReader; close: () => void }) {
  const [chosen, setChosen] = createSignal<string | null>(null)
  const providers = () => props.vpn.status.data()?.providers ?? []
  const active = () => props.vpn.status.data()?.activeProxy
  const provider = createMemo(() =>
    providers().find(p => p.id === chosen()) ??
    providers().find(p => p.nodes.some(n => n.name === active())) ??
    providers()[0],
  )
  const blocked = () => !props.vpn.ready() || props.vpn.busy()
  const mutationsBlocked = () => blocked() || !props.vpn.controlsReady()
  const statusLabel = () => modeLabel(props.vpn.ready() ? props.vpn.status.data()?.mode : null)
  const currentMode = () => props.vpn.status.data()?.mode
  const rulesActive = () => currentMode() === 'rule'
  const generalOn = () => props.vpn.status.data()?.enabled === true
  const aiOn = () => props.vpn.status.data()?.aiEnabled === true
  const generalGate = () => props.vpn.status.data()?.generalGate
  const aiGate = () => props.vpn.status.data()?.aiGate
  const aiNodes = () => props.vpn.status.data()?.aiNodes
  const aiNodeReady = () => {
    const nodes = aiNodes()
    return !!nodes?.selected && nodes.options.includes(nodes.selected)
  }
  const aiNodeIssue = () => {
    const nodes = aiNodes()
    if (!nodes) return 'AI-NODES не настроен'
    if (!nodes.options.length) return 'AI-NODES: нет серверов'
    if (!aiNodeReady()) return 'AI-NODES: выберите сервер подписки'
    return null
  }
  return (
    <section aria-label="Управление VPN" class="flex min-h-0 max-h-[min(520px,80dvh)] flex-col overflow-hidden text-xs" data-vpn-panel>
      <header class="flex shrink-0 items-center justify-between gap-2 px-3 pt-3 pb-2">
        <div class="flex items-center gap-1.5 font-medium"><Shield class="size-3.5" /><span>{statusLabel()}</span></div>
        <div class="flex items-center gap-1">
          <Button aria-label="Обновить пинги VPN" class="h-7 w-7 p-0" disabled={blocked()} onClick={() => props.vpn.probe()} size={null} title="Измерить задержки" variant="ghost"><RefreshCw class={cn('size-3.5', props.vpn.busy() && 'animate-spin')} /></Button>
          <Button aria-label="Закрыть управление VPN" class="h-7 w-7 p-0" onClick={props.close} size={null} variant="ghost"><ChevronDown class="size-4" /></Button>
        </div>
      </header>
      <div class="min-h-0 flex-auto space-y-2 overflow-y-auto overscroll-contain px-3 pb-3" data-vpn-scroll>
        <SettingsAccess version={props.vpn.status.data()?.version} />
        <Show when={props.vpn.failure()}>{message => <p class="shrink-0 leading-relaxed text-warning" role="alert">{message()}</p>}</Show>
        <Show when={props.vpn.problem()}><div class="space-y-2 rounded-md bg-muted p-3"><p role="alert">{props.vpn.problem()}</p><Button onClick={() => props.vpn.refresh()} size="sm" variant="outline">Повторить запрос VPN</Button></div></Show>
        <Show when={!props.vpn.status.data() && !props.vpn.status.error()}><p aria-busy="true" class="flex items-center gap-2 py-6 text-muted-foreground"><LoaderCircle class="size-3.5 animate-spin" />Читаю состояние Mihomo…</p></Show>
        <Show when={props.vpn.ready()}>
          <Show when={!props.vpn.controlsReady()}><p role="alert" class="text-warning">Проверьте конфигурацию групп маршрутизации Mihomo. Управление недоступно.</p></Show>
          <Show when={!rulesActive()}>
            <p class="rounded-md bg-muted p-2.5 text-[11px] text-warning" role="alert">
              Глобальный режим Mihomo: {currentMode()}. Правила маршрутизации сейчас обходятся. Переключение восстановит режим Rule.
            </p>
          </Show>
          <div class="space-y-1">
            <div class="flex min-w-0 items-center justify-between gap-2">
              <span class="flex min-w-0 items-center gap-1.5 font-medium"><Shield class="size-3.5 shrink-0" />Весь интернет</span>
              <Button class="h-7 shrink-0 gap-1.5 px-2 text-xs" disabled={mutationsBlocked() || !generalGate()} onClick={() => props.vpn.power()} size={null} title={generalGate() ? 'Обычный интернет-трафик' : 'GENERAL-GATE не настроен'} variant={generalOn() ? 'default' : 'outline'}><Power class="size-3.5" />{!generalGate() ? 'Не настроено' : generalOn() ? 'Через VPN' : rulesActive() ? 'Напрямую' : 'Включить VPN'}</Button>
            </div>
            <div class="flex min-w-0 items-center justify-between gap-2">
              <span class="flex min-w-0 items-center gap-1.5 font-medium"><Bot class="size-3.5 shrink-0" />Нейросети</span>
              <Button class="h-7 shrink-0 gap-1.5 px-2 text-xs" disabled={mutationsBlocked() || !aiGate() || (!aiOn() && !aiNodeReady())} onClick={() => props.vpn.aiPower()} size={null} title={aiNodeIssue() ?? props.vpn.status.data()?.aiProxy ?? 'AI Gate'} variant={aiOn() ? 'default' : 'outline'}><Power class="size-3.5" />{!aiGate() ? 'Не настроено' : aiOn() ? 'Через VPN' : !rulesActive() ? 'Восстановить Rule' : aiGate()?.selected === 'REJECT' ? 'Заблокированы' : !aiNodeReady() ? 'Нет AI-узла' : 'Включить VPN'}</Button>
            </div>
            <Show when={aiNodeIssue()}>{message => <p class="text-[11px] text-warning" role="status">{message()}</p>}</Show>
            <Show when={aiNodeReady() && props.vpn.status.data()?.aiProxy !== active()}><p class="truncate text-[11px] text-muted-foreground" title={props.vpn.status.data()?.aiProxy ?? ''}>AI: {props.vpn.status.data()?.aiProxy}</p></Show>
          </div>
          <div class="flex shrink-0 items-start gap-3"><p class="min-w-0 flex-1 leading-relaxed break-words">{active() ?? 'Сервер не выбран'}</p></div>
          <Show when={providers().length} fallback={<p class="py-5 text-muted-foreground">В группе нет серверов. Настройки Mihomo остаются без изменений.</p>}>
            <SegmentedControl aria-label="Подписка VPN" class="max-w-full overflow-x-auto" onValueChange={id => setChosen(id)} value={provider()?.id ?? null}>
              <For each={providers()} keyed={p => p.id}>{p => <SegmentedControlItem value={p().id}>{p().name}<span class="text-muted-foreground">{p().nodes.length}</span></SegmentedControlItem>}</For>
            </SegmentedControl>
            <div aria-label="Серверы VPN" class="space-y-1">
              <For each={provider()?.nodes ?? []} keyed={n => n.name}>{n => (
                <Button aria-label={`Выбрать сервер ${n().name}`} aria-pressed={active() === n().name ? 'true' : 'false'} class={cn('h-auto min-h-9 w-full justify-start gap-2 rounded-md px-2 py-2 text-left text-xs font-normal whitespace-normal hover:shadow-xs', active() === n().name && 'bg-muted')} disabled={mutationsBlocked()} onClick={() => props.vpn.select(n().name)} size={null} variant="ghost">
                  <span class="w-3.5 shrink-0"><Show when={active() === n().name}><Check class="size-3.5" /></Show></span><span class="min-w-0 flex-1 break-words">{n().name}</span><span class="shrink-0 font-mono text-[11px] text-muted-foreground">{props.vpn.nodeDelay(n().name, n().delay) === null ? '—' : `${props.vpn.nodeDelay(n().name, n().delay)} ms`}</span>
                </Button>
              )}</For>
              <Show when={provider() && !provider()!.nodes.length}><p class="p-3 text-muted-foreground">В этой подписке нет доступных серверов.</p></Show>
            </div>
          </Show>
        </Show>
        <details class="text-[11px] leading-relaxed text-muted-foreground">
          <summary class="cursor-pointer">О маршрутизации и защите</summary>
          <p class="pt-1">Общий VPN и AI Gate управляются отдельно. AI Gate использует узлы подписок и исключает DIRECT и статические прокси. Блокировка совпавших доменов зависит от работающего Mihomo в режиме Rule и настроенных групп. Защита при падении Mihomo требует отдельной проверки системного kill switch.</p>
        </details>
      </div>
    </section>
  )
}

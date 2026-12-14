import { useCallback, useEffect, useEffectEvent, useRef } from "react"

const REFRESH_INTERVAL = 30_000

export function startVisibleRefresh(load, { poll = true, interval = REFRESH_INTERVAL } = {}) {
    let request = null

    const run = async (replace = false) => {
        if (replace) request?.abort()
        else if (request || (poll && document.visibilityState !== "visible")) return

        const controller = new AbortController()
        request = controller
        try {
            await load(controller.signal)
        } finally {
            if (request === controller) request = null
        }
    }

    const refresh = () => run()
    refresh()
    const timer = poll ? window.setInterval(refresh, interval) : null
    if (poll) document.addEventListener("visibilitychange", refresh)

    return {
        refresh: () => run(true),
        stop() {
            if (timer !== null) window.clearInterval(timer)
            document.removeEventListener("visibilitychange", refresh)
            request?.abort()
        },
    }
}

export default function useVisibleRefresh(load, { key, poll = true, paused = false, interval } = {}) {
    const loadLatest = useEffectEvent(load)
    const watcher = useRef(null)

    useEffect(() => {
        if (paused) return

        const active = startVisibleRefresh((signal) => loadLatest(signal), { poll, interval })
        watcher.current = active
        return () => {
            watcher.current = null
            active.stop()
        }
    }, [key, poll, paused, interval])

    return useCallback(() => watcher.current?.refresh(), [])
}

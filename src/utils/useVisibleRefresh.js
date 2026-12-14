import { useCallback, useEffect, useEffectEvent, useRef } from "react"
import { LIVE_DATA_UPDATE } from "./useLiveUpdates"

const REFRESH_INTERVAL = 30_000

export function startVisibleRefresh(load, { poll = true, interval = REFRESH_INTERVAL, topic } = {}) {
    let request = null
    let updateTimer = null
    let updatePending = false

    const run = async (replace = false) => {
        if (replace) request?.abort()
        else if (request || (poll && document.visibilityState !== "visible")) return

        const controller = new AbortController()
        request = controller
        try {
            await load(controller.signal)
        } finally {
            if (request === controller) {
                request = null
                if (updatePending && !controller.signal.aborted) scheduleUpdate()
            }
        }
    }

    const scheduleUpdate = () => {
        if (updateTimer !== null) return
        updateTimer = window.setTimeout(() => {
            updateTimer = null
            updatePending = Boolean(request)
            if (!updatePending) run()
        }, 100)
    }

    const onDataUpdate = ({ detail }) => {
        if (detail === "ready" || detail === "catalog" || detail === "account" || detail === topic) scheduleUpdate()
    }

    const refresh = () => run()
    refresh()
    const timer = poll ? window.setInterval(refresh, interval) : null
    if (poll) {
        document.addEventListener("visibilitychange", refresh)
        document.addEventListener(LIVE_DATA_UPDATE, onDataUpdate)
    }

    return {
        refresh: () => run(true),
        stop() {
            if (timer !== null) window.clearInterval(timer)
            if (updateTimer !== null) window.clearTimeout(updateTimer)
            document.removeEventListener("visibilitychange", refresh)
            document.removeEventListener(LIVE_DATA_UPDATE, onDataUpdate)
            request?.abort()
        },
    }
}

export default function useVisibleRefresh(load, { key, poll = true, paused = false, interval, topic } = {}) {
    const loadLatest = useEffectEvent(load)
    const watcher = useRef(null)

    useEffect(() => {
        if (paused) return

        const active = startVisibleRefresh((signal) => loadLatest(signal), { poll, interval, topic })
        watcher.current = active
        return () => {
            watcher.current = null
            active.stop()
        }
    }, [key, poll, paused, interval, topic])

    return useCallback(() => watcher.current?.refresh(), [])
}

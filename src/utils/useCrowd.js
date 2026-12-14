import { useSyncExternalStore } from "react"
import api from "../api/axios"
import { startVisibleRefresh } from "./useVisibleRefresh"

// one shared copy of the crowd data for every card on the page
let cache = {}
let watcher = null
const listeners = new Set()

async function load(signal) {
    try {
        const { data } = await api.get("/crowd", { signal, background: true })
        if (signal.aborted) return
        cache = data
        listeners.forEach((notify) => notify())
    } catch {
        // Keep the last crowd report until the next update.
    }
}

function subscribe(notify) {
    listeners.add(notify)
    if (!watcher) watcher = startVisibleRefresh(load, { topic: "availability" })
    return () => {
        listeners.delete(notify)
        if (listeners.size) return
        watcher.stop()
        watcher = null
    }
}

export default function useCrowd() {
    return useSyncExternalStore(subscribe, () => cache)
}

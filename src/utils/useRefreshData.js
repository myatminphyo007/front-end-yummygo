import { useState } from "react"
import useVisibleRefresh from "./useVisibleRefresh"

export default function useRefreshData(load, { key, paused, interval, topic } = {}) {
    const [result, setResult] = useState(null)
    const current = result?.key === key ? result : null

    const refresh = useVisibleRefresh(async (signal) => {
        try {
            const data = await load({ signal, background: Boolean(current) })
            if (!signal.aborted) setResult({ key, data })
        } catch (error) {
            if (signal.aborted) return
            const status = error.response?.status
            const unavailable = status === 401 || status === 403 || status === 404
            if (current?.data === undefined || unavailable) setResult({ key, error })
        }
    }, { key, paused, interval, topic })

    return { data: current?.data, error: current?.error, loading: !current, refresh }
}

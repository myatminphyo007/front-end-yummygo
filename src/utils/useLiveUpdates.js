import { useEffect } from "react"
import api from "../api/axios"
import { useAuth } from "../context/AuthContext"

export const LIVE_DATA_UPDATE = "yg:live-data-update"

export default function useLiveUpdates() {
    const { user } = useAuth()
    const token = user ? localStorage.getItem("token") : null

    useEffect(() => {
        const url = `${api.defaults.baseURL.replace(/\/+$/, "")}/live-updates`
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        let connection = null
        let retry = null
        let delay = 1_000
        let pageActive = true

        const connect = async () => {
            if (!pageActive || connection || document.visibilityState !== "visible") return
            window.clearTimeout(retry)

            const controller = new AbortController()
            connection = controller

            try {
                const response = await fetch(url, { headers, signal: controller.signal, cache: "no-store" })
                if (!response.ok || !response.body || !response.headers.get("content-type")?.includes("application/x-ndjson")) {
                    throw new Error("Live updates unavailable")
                }

                const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
                let buffer = ""
                try {
                    while (!controller.signal.aborted) {
                        const { done, value } = await reader.read()
                        if (done || controller.signal.aborted) break

                        const lines = (buffer + value).split("\n")
                        buffer = lines.pop()
                        for (const line of lines) {
                            if (!line) continue
                            const topic = JSON.parse(line)
                            if (topic === "ready") delay = 1_000
                            document.dispatchEvent(new CustomEvent(LIVE_DATA_UPDATE, { detail: topic }))
                        }
                    }
                } finally {
                    reader.releaseLock()
                }
            } catch {
                // The regular refresh still runs while the connection is unavailable.
            } finally {
                if (connection === controller) {
                    connection = null
                    controller.abort()
                    retry = window.setTimeout(connect, delay)
                    delay = Math.min(delay * 2, 30_000)
                }
            }
        }

        const stop = () => {
            window.clearTimeout(retry)
            connection?.abort()
            connection = null
        }
        const onVisibility = () => {
            if (document.visibilityState === "visible") connect()
            else stop()
        }
        const hidePage = () => {
            pageActive = false
            stop()
        }
        const showPage = () => {
            pageActive = true
            onVisibility()
        }

        connect()
        document.addEventListener("visibilitychange", onVisibility)
        window.addEventListener("pagehide", hidePage)
        window.addEventListener("pageshow", showPage)
        return () => {
            document.removeEventListener("visibilitychange", onVisibility)
            window.removeEventListener("pagehide", hidePage)
            window.removeEventListener("pageshow", showPage)
            hidePage()
        }
    }, [token])
}

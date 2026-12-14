import { useEffect } from "react"

const NOTIFICATION_LINKS = "yg:notification-links"

export function refreshNotificationLinks(links) {
    if (links.length) window.dispatchEvent(new CustomEvent(NOTIFICATION_LINKS, { detail: links }))
}

export default function useNotificationRefresh(path, refresh) {
    useEffect(() => {
        const refreshLinkedPage = (event) => {
            if (event.detail.includes(path)) refresh()
        }
        window.addEventListener(NOTIFICATION_LINKS, refreshLinkedPage)
        return () => window.removeEventListener(NOTIFICATION_LINKS, refreshLinkedPage)
    }, [path, refresh])
}

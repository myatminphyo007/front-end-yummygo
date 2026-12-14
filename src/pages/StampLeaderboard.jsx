import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import api from "../api/axios"
import { useLang } from "../context/LanguageContext"
import TakoLoader from "../components/TakoLoader"
import { artSrc } from "../utils/petArt"
import useVisibleRefresh from "../utils/useVisibleRefresh"

export default function StampLeaderboard() {
    const { lang, t } = useLang()
    const [result, setResult] = useState(null)
    const [loadingMore, setLoadingMore] = useState(false)
    const [loadMoreError, setLoadMoreError] = useState(false)
    const loadMoreController = useRef(null)
    const pagesLoaded = useRef(1)

    useEffect(() => () => loadMoreController.current?.abort(), [])

    useVisibleRefresh(async (signal) => {
        if (loadMoreController.current) return

        const pageCount = pagesLoaded.current
        const config = { signal, background: Boolean(result) }

        try {
            let { data } = await api.get("/pet/leaderboard", config)
            const leaders = new Map(data.leaders.map((entry) => [entry.id, entry]))

            // Each page needs the cursor from the updated page above it.
            for (let page = 1; page < pageCount && data.nextCursor; page++) {
                if (signal.aborted || loadMoreController.current || pagesLoaded.current !== pageCount) return
                const response = await api.get("/pet/leaderboard", { ...config, params: { cursor: data.nextCursor } })
                data = response.data
                for (const entry of data.leaders) {
                    if (!leaders.has(entry.id)) leaders.set(entry.id, entry)
                }
            }

            if (!signal.aborted && !loadMoreController.current && pagesLoaded.current === pageCount) {
                setResult({ data: { ...data, leaders: [...leaders.values()] } })
            }
        } catch {
            if (!signal.aborted) setResult((previous) => previous ?? { error: true })
        }
    }, { topic: "mascots", paused: loadingMore })

    const loadMore = async () => {
        const cursor = result?.data?.nextCursor
        if (!cursor || loadMoreController.current) return

        const controller = new AbortController()
        const { signal } = controller
        loadMoreController.current = controller
        setLoadingMore(true)
        setLoadMoreError(false)

        try {
            const { data } = await api.get("/pet/leaderboard", { params: { cursor }, signal })
            if (signal.aborted) return

            pagesLoaded.current += 1
            setResult(({ data: previous }) => {
                const knownIds = new Set(previous.leaders.map((entry) => entry.id))
                const newLeaders = data.leaders.filter((entry) => !knownIds.has(entry.id))
                return { data: { ...data, leaders: [...previous.leaders, ...newLeaders] } }
            })
        } catch {
            if (!signal.aborted) setLoadMoreError(true)
        } finally {
            loadMoreController.current = null
            if (!signal.aborted) setLoadingMore(false)
        }
    }

    const renderEntry = (entry, isMine = false) => (
        <Link className="stamp-rank-entry" to={`/customers/${entry.id}`}>
            <span className="stamp-rank-place">
                {entry.rank == null ? "—" : `#${entry.rank}`}
            </span>
            <img className="stamp-rank-art" src={artSrc(entry.mascot)} alt="" />
            <span className="stamp-rank-name">
                <strong>{entry.mascot.name || t("ranking.unnamedMascot")}</strong>
                <span className="muted">{isMine ? t("ranking.you") : entry.name}</span>
            </span>
            <span className="stamp-rank-score">
                <img src="/stamp.png" alt="" />
                <strong>{entry.stamps.toLocaleString(lang)}</strong>
                <span>{t("ranking.stamps")}</span>
            </span>
        </Link>
    )

    return (
        <div className="container">
            <header className="stamp-ranking-heading">
                <h1>{t("ranking.title")}</h1>
                <p className="muted">{t("ranking.description")}</p>
            </header>
            {!result && <TakoLoader size={64} label={t("stalls.loading")} />}
            {result?.error && <p className="empty" role="alert">{t("ranking.loadError")}</p>}
            {result?.data && (
                <>
                    <section className="stamp-ranking-mine">
                        <h3>{t("ranking.yourRank")}</h3>
                        {renderEntry(result.data.me, true)}
                    </section>
                    {result.data.leaders.length === 0 ? (
                        <p className="empty">{t("ranking.empty")}</p>
                    ) : (
                        <ol className="stamp-ranking" role="list" aria-label={t("ranking.title")}>
                            {result.data.leaders.map((entry) => (
                                <li key={entry.id}>{renderEntry(entry, entry.id === result.data.me.id)}</li>
                            ))}
                        </ol>
                    )}
                    {result.data.nextCursor && (
                        <div className="stamp-ranking-more">
                            {loadMoreError && <p className="error-text" role="alert">{t("ranking.loadMoreError")}</p>}
                            <button className="btn outline" type="button" disabled={loadingMore} onClick={loadMore}>
                                {t(loadingMore ? "stalls.loading" : "ranking.seeMore")}
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

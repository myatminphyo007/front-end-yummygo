import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import api from "../api/axios"
import { useLang } from "../context/LanguageContext"
import TakoLoader from "../components/TakoLoader"
import { artSrc } from "../utils/petArt"

export default function StampLeaderboard() {
    const { lang, t } = useLang()
    const [result, setResult] = useState(null)
    const [loadingMore, setLoadingMore] = useState(false)
    const [loadMoreError, setLoadMoreError] = useState(false)
    const requestController = useRef(null)

    useEffect(() => {
        const controller = new AbortController()
        requestController.current = controller
        api.get("/pet/leaderboard", { signal: controller.signal })
            .then(({ data }) => setResult({ data }))
            .catch(() => {
                if (!controller.signal.aborted) setResult({ error: true })
            })
        return () => controller.abort()
    }, [])

    const loadMore = async () => {
        const cursor = result?.data?.nextCursor
        if (!cursor || loadingMore) return

        const signal = requestController.current.signal
        setLoadingMore(true)
        setLoadMoreError(false)

        try {
            const { data } = await api.get("/pet/leaderboard", { params: { cursor }, signal })
            setResult(({ data: previous }) => ({
                data: { ...data, leaders: [...previous.leaders, ...data.leaders] },
            }))
        } catch {
            if (!signal.aborted) setLoadMoreError(true)
        } finally {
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

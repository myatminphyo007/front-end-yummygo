import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import api from "../api/axios"
import { useLang } from "../context/LanguageContext"
import TakoLoader from "../components/TakoLoader"
import { artSrc } from "../utils/petArt"

export default function StampLeaderboard() {
    const { lang, t } = useLang()
    const [result, setResult] = useState(null)

    useEffect(() => {
        const controller = new AbortController()
        api.get("/pet/leaderboard", { signal: controller.signal })
            .then(({ data }) => setResult({ data }))
            .catch(() => {
                if (!controller.signal.aborted) setResult({ error: true })
            })
        return () => controller.abort()
    }, [])

    const renderEntry = (entry, isMine = false) => (
        <Link className="stamp-rank-entry" to={`/customers/${entry.id}`}>
            <span className="stamp-rank-place" aria-label={isMine ? t("ranking.you") : undefined}>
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
            <div className="section-title">
                <h2>{t("ranking.title")}</h2>
            </div>
            <p className="muted">{t("ranking.description")}</p>
            {!result && <TakoLoader size={64} label={t("stalls.loading")} />}
            {result?.error && <p className="empty" role="alert">{t("ranking.loadError")}</p>}
            {result?.data && (
                <>
                    {result.data.leaders.length === 0 ? (
                        <p className="empty">{t("ranking.empty")}</p>
                    ) : (
                        <ol className="stamp-ranking" role="list">
                            {result.data.leaders.map((entry) => (
                                <li key={entry.id}>{renderEntry(entry, entry.id === result.data.me.id)}</li>
                            ))}
                        </ol>
                    )}
                    <section className="stamp-ranking-mine">
                        <h3>{t("ranking.yourRank")}</h3>
                        {renderEntry(result.data.me, true)}
                    </section>
                </>
            )}
        </div>
    )
}

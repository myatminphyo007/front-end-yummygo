import { Link, useNavigate } from "react-router-dom"
import { useLang } from "../context/LanguageContext"

export default function BackButton({ to, labelKey = "nav.stalls" }) {
    const navigate = useNavigate()
    const { t } = useLang()

    // React Router starts its history index at zero on a direct entry.
    const canGoBack = !to && window.history.state?.idx > 0

    return (
        <div className="container page-back">
            {canGoBack ? (
                <button type="button" className="btn outline small" onClick={() => navigate(-1)}>
                    ← {t("common.back")}
                </button>
            ) : (
                <Link className="btn outline small" to={to ?? "/stalls"} replace={!to}>
                    ← {t(labelKey)}
                </Link>
            )}
        </div>
    )
}

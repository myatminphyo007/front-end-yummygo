import { Link, useNavigate } from "react-router-dom"
import { useLang } from "../context/LanguageContext"

export default function BackButton() {
    const navigate = useNavigate()
    const { t } = useLang()

    // React Router starts its history index at zero on a direct entry.
    const canGoBack = window.history.state?.idx > 0

    return (
        <div className="container page-back">
            {canGoBack ? (
                <button type="button" className="btn outline small" onClick={() => navigate(-1)}>
                    ← {t("common.back")}
                </button>
            ) : (
                <Link className="btn outline small" to="/stalls" replace>
                    ← {t("nav.stalls")}
                </Link>
            )}
        </div>
    )
}

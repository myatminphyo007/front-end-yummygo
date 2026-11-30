import { useEffect, useState } from "react"
import { Link, useParams } from "react-router-dom"
import api from "../api/axios"
import { useAuth } from "../context/AuthContext"
import { useLang } from "../context/LanguageContext"
import { Avatar } from "../components/PetFace"
import TakoLoader from "../components/TakoLoader"
import { artSrc } from "../utils/petArt"

export default function CustomerProfile() {
    const { id } = useParams()
    const { user } = useAuth()
    const { lang, t } = useLang()
    const [result, setResult] = useState(null)

    useEffect(() => {
        const controller = new AbortController()
        api.get(`/pet/customers/${encodeURIComponent(id)}`, { signal: controller.signal })
            .then(({ data }) => setResult({ id, data }))
            .catch((error) => {
                if (controller.signal.aborted) return
                setResult({ id, error: error.response?.status === 404 ? "ranking.profileMissing" : "ranking.profileError" })
            })
        return () => controller.abort()
    }, [id])

    const current = result?.id === id ? result : null
    const customer = current?.data
    const isMine = id === user?._id

    return (
        <div className="container">
            <div className="section-title">
                <h2>{t("ranking.customerProfile")}</h2>
            </div>
            {!current && <TakoLoader size={64} label={t("stalls.loading")} />}
            {current?.error && <p className="empty" role="alert">{t(current.error)}</p>}
            {customer && (
                <div className="panel customer-profile">
                    <div className="customer-profile-art">
                        <img src={artSrc(customer.mascot)} alt="" />
                    </div>
                    <div className="customer-profile-detail">
                        <div className="customer-profile-person">
                            <Avatar src={customer.profileImage} name={customer.name} size={44} />
                            <strong>{customer.name}</strong>
                        </div>
                        <h3>{customer.mascot.name || t("ranking.unnamedMascot")}</h3>
                        <p className="muted">{t(`pet.stage.${customer.mascot.stage}`)}</p>
                        <div className="stamp-rank-score">
                            <img src="/stamp.png" alt="" />
                            <strong>{customer.stamps.toLocaleString(lang)}</strong>
                            <span>{t("ranking.stamps")}</span>
                        </div>
                        {isMine && <Link className="btn outline small" to="/stamps">{t("pet.title")}</Link>}
                    </div>
                </div>
            )}
        </div>
    )
}

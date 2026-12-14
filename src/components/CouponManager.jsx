import { useState } from "react"
import api from "../api/axios"
import { useToast } from "../context/ToastContext"
import { useLang } from "../context/LanguageContext"
import useRefreshData from "../utils/useRefreshData"

export default function CouponManager() {
    const { showToast } = useToast()
    const { t } = useLang()
    const [code, setCode] = useState("")
    const [lookup, setLookup] = useState("")
    const [using, setUsing] = useState(false)
    const { data: coupon, error, refresh } = useRefreshData((config) =>
        api.get(`/reservations/coupon/${encodeURIComponent(lookup)}`, config).then(({ data }) => data), {
        key: lookup,
        paused: !lookup,
    })

    const handleFind = (e) => {
        e.preventDefault()
        const next = code.trim().toUpperCase()
        if (next && next === lookup) refresh()
        else setLookup(next)
    }

    const handleUse = async () => {
        if (using) return
        setUsing(true)
        try {
            await api.put(`/reservations/coupon/${coupon._id}/use`)
            showToast(t("coupon.usedDone"))
        } catch (err) {
            showToast(err.response?.data?.message || "Could not use coupon")
        } finally {
            await refresh()
            setUsing(false)
        }
    }

    return (
        <>
            <div className="section-title" style={{ marginTop: 40 }}>
                <h2>🎁 {t("coupon.title")}</h2>
            </div>

            <form className="search-row" onSubmit={handleFind} style={{ margin: "0 0 20px" }}>
                <input
                    placeholder={t("coupon.placeholder")}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                />
                <button className="btn" type="submit">{t("coupon.find")}</button>
            </form>

            {error && <div className="empty">{t("coupon.notFound")}</div>}

            {coupon && (
                <div className="coupon-card">
                    <div className="coupon-code">{coupon.code.replace(/^FREE-/, "")}</div>
                    <p style={{ margin: "0 0 4px" }}>
                        <strong>{t("coupon.visitor")}:</strong> {coupon.user?.name}
                    </p>
                    <p style={{ margin: "0 0 12px" }}>
                        <strong>{t("coupon.reward")}:</strong> {coupon.rewardName}
                    </p>

                    <span className={`status ${coupon.status === "active" ? "approved" : "completed"}`}>
                        {coupon.status === "active" ? t("coupon.active") : t("coupon.used")}
                    </span>

                    {coupon.status === "active" && (
                        <div style={{ marginTop: 16 }}>
                            <button className="btn" onClick={handleUse} disabled={using}>
                                ✓ {t("coupon.use")}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </>
    )
}

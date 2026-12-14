import { useEffect, useMemo, useState } from "react"
import api from "../api/axios"
import { useToast } from "../context/ToastContext"
import { useLang } from "../context/LanguageContext"
import RequestManager from "../components/RequestManager"
import CouponManager from "../components/CouponManager"
import SlotManager from "../components/SlotManager"
import MenuManager from "../components/MenuManager"
import useRefreshData from "../utils/useRefreshData"

const MAX_GALLERY = 3

export default function OwnerDashboard() {
    const { showToast } = useToast()
    const { t } = useLang()
    const { data: shop, loading, refresh: loadShop } = useRefreshData((config) =>
        api.get("/shops/my", config).then(({ data }) => data))
    const { data: festivals = [] } = useRefreshData((config) =>
        api.get("/festivals", config).then(({ data }) => data))
    const [draft, setDraft] = useState({})
    const [image, setImage] = useState(null)
    const [newGallery, setNewGallery] = useState([])
    const [error, setError] = useState("")
    const [saving, setSaving] = useState(false)

    const { stampRally, stampsNeeded, rewardName, removedPhotos, ...form } = {
        festival: shop?.festival?._id || "",
        name: shop?.name || "",
        category: shop?.category || "",
        description: shop?.description || "",
        locationNote: shop?.locationNote || "",
        stampRally: Boolean(shop?.stampRally),
        stampsNeeded: shop?.stampsNeeded || 3,
        rewardName: shop?.rewardName || "",
        removedPhotos: [],
        ...draft,
    }
    const keepGallery = (shop?.gallery || []).filter((url) => !removedPhotos.includes(url))

    // small previews of the photos that were just chosen
    const newPreviews = useMemo(
        () => newGallery.map((file) => URL.createObjectURL(file)),
        [newGallery]
    )
    useEffect(() => {
        return () => newPreviews.forEach((url) => URL.revokeObjectURL(url))
    }, [newPreviews])

    const editField = (name, value) => setDraft((current) => ({ ...current, [name]: value }))
    const handleChange = (e) => editField(e.target.name, e.target.value)

    const slotsLeft = MAX_GALLERY - keepGallery.length - newGallery.length

    const handleAddPhotos = (e) => {
        const files = Array.from(e.target.files)
        e.target.value = "" // lets the owner pick the same file again later

        if (files.length > slotsLeft) showToast(t("owner.photoLimit"))
        setNewGallery([...newGallery, ...files.slice(0, Math.max(0, slotsLeft))])
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (saving) return
        setError("")
        setSaving(true)
        try {
            const data = new FormData()
            Object.entries(form).forEach(([key, value]) => data.append(key, value))
            data.append("stampRally", stampRally)
            data.append("stampsNeeded", stampsNeeded)
            data.append("rewardName", rewardName)
            data.append("keepGallery", JSON.stringify(keepGallery))
            if (image) data.append("image", image)
            newGallery.forEach((file) => data.append("gallery", file))

            if (shop) await api.put("/shops/my", data)
            else await api.post("/shops", data)

            showToast(shop ? t("owner.updated") : t("owner.created"))
            await loadShop()
            setDraft((current) => current === draft ? {} : current)
            setImage((current) => current === image ? null : current)
            setNewGallery((current) => current === newGallery ? [] : current)
        } catch (err) {
            setError(err.response?.data?.message || "Could not save stall")
        } finally {
            setSaving(false)
        }
    }

    const handleDelete = async () => {
        if (saving || !window.confirm(t("owner.confirmDelete", { name: shop.name }))) return

        setSaving(true)
        try {
            await api.delete("/shops/my")
            showToast(t("owner.deleted"))

            await loadShop()
            setDraft({})
            setImage(null)
            setNewGallery([])
            setError("")
        } catch (err) {
            showToast(err.response?.data?.message || "Could not delete stall")
        } finally {
            setSaving(false)
        }
    }

    if (loading) return <div className="container">{t("stalls.loading")}</div>

    return (
        <div className="container">
            <div className="section-title">
                <h2>{shop ? t("owner.editTitle") : t("owner.createTitle")}</h2>
            </div>

            <form className="panel inline-form" onSubmit={handleSubmit}>
                {error && <p className="error-text full">{error}</p>}

                <label className="full">
                    {t("owner.festival")}
                    <select name="festival" value={form.festival} onChange={handleChange} required>
                        <option value="">{t("owner.chooseFestival")}</option>
                        {festivals.map((f) => (
                            <option key={f._id} value={f._id}>
                                {f.name} ({f.place})
                            </option>
                        ))}
                    </select>
                </label>

                <label>
                    {t("owner.stallName")}
                    <input name="name" value={form.name} onChange={handleChange} required />
                </label>

                <label>
                    {t("owner.category")}
                    <input
                        name="category"
                        placeholder={t("owner.categoryHint")}
                        value={form.category}
                        onChange={handleChange}
                    />
                </label>

                <label className="full">
                    {t("owner.description")}
                    <textarea name="description" rows="3" value={form.description} onChange={handleChange} />
                </label>

                <label className="full">
                    {t("owner.mainPhoto")}
                    <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
                </label>

                {/* location photos */}
                <div className="full">
                    <strong>📍 {t("owner.locationPhotos")}</strong>
                    <p className="muted" style={{ margin: "4px 0 10px" }}>{t("owner.locationPhotosHint")}</p>

                    <div className="photo-edit-row">
                        {keepGallery.map((url) => (
                            <div key={url} className="photo-edit">
                                <img src={url} alt="" />
                                <button
                                    type="button"
                                    title={t("owner.removePhoto")}
                                    onClick={() => editField("removedPhotos", [...removedPhotos, url])}
                                >
                                    ×
                                </button>
                            </div>
                        ))}

                        {newPreviews.map((url, i) => (
                            <div key={url} className="photo-edit is-new">
                                <img src={url} alt="" />
                                <button
                                    type="button"
                                    title={t("owner.removePhoto")}
                                    onClick={() => setNewGallery(newGallery.filter((_, idx) => idx !== i))}
                                >
                                    ×
                                </button>
                            </div>
                        ))}

                        {slotsLeft > 0 && (
                            <label className="photo-add">
                                <span>＋</span>
                                <small>{t("owner.addPhotos")}</small>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleAddPhotos}
                                    style={{ display: "none" }}
                                />
                            </label>
                        )}
                    </div>
                    <p className="muted" style={{ margin: "8px 0 0" }}>
                        {keepGallery.length + newGallery.length} / {MAX_GALLERY}
                    </p>
                </div>

                <label className="full">
                    {t("owner.locationNote")}
                    <input
                        name="locationNote"
                        maxLength="200"
                        placeholder={t("owner.locationNoteHint")}
                        value={form.locationNote}
                        onChange={handleChange}
                    />
                </label>

                <label
                    className="full"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 14,
                        background: "var(--blush)",
                        borderRadius: 12,
                        cursor: "pointer",
                    }}
                >
                    <input
                        type="checkbox"
                        checked={stampRally}
                        onChange={(e) => editField("stampRally", e.target.checked)}
                        style={{ width: 22, height: 22, margin: 0 }}
                    />
                    <span>
                        🏅 <strong>{t("owner.stampRally")}</strong>
                        <br />
                        <span className="muted" style={{ fontWeight: 400 }}>{t("owner.stampRallyHint")}</span>
                    </span>
                </label>

                {stampRally && (
                    <>
                        <label>
                            {t("owner.stampsNeeded")}
                            <input
                                type="number"
                                min="1"
                                max="20"
                                value={stampsNeeded}
                                onChange={(e) => editField("stampsNeeded", e.target.value)}
                                required
                            />
                        </label>

                        <label>
                            {t("owner.rewardName")}
                            <input
                                value={rewardName}
                                placeholder={t("owner.rewardHint")}
                                onChange={(e) => editField("rewardName", e.target.value)}
                                required
                            />
                        </label>
                    </>
                )}

                <div className="full">
                    <button className="btn" type="submit" disabled={saving}>
                        {shop ? t("owner.save") : t("owner.create")}
                    </button>
                </div>
            </form>

            {shop && <RequestManager key={shop._id} />}
            {shop?.stampRally && <CouponManager key={shop._id} />}
            {shop && <SlotManager key={shop._id} shop={shop} />}
            {shop && <MenuManager key={shop._id} shop={shop} />}

            {shop && (
                <div className="danger-zone">
                    <h3>⚠ {t("owner.dangerTitle")}</h3>
                    <p className="muted">{t("owner.deleteHint")}</p>
                    <button className="btn danger" onClick={handleDelete} disabled={saving}>
                        🗑 {t("owner.delete")}
                    </button>
                </div>
            )}
        </div>
    )
}

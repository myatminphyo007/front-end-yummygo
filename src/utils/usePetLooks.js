import api from "../api/axios"
import { useAuth } from "../context/AuthContext"
import useRefreshData from "./useRefreshData"

// asks for the look of many visitors' mascots at once: { userId: { stage, gender, outfit, mood, name } }
export default function usePetLooks(ids) {
    const { user } = useAuth()
    const key = [...new Set(ids.filter(Boolean))].sort().join(",")
    const { data } = useRefreshData((config) =>
        api.get("/pet/looks", { ...config, params: { ids: key } }).then(({ data }) => data), {
        key: `${user?._id ?? user?.id}:${key}`,
        paused: !user || !key,
        topic: "mascots",
    })
    return data ?? {}
}

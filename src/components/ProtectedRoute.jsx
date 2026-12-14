import { Fragment } from "react"
import { Navigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

export default function ProtectedRoute({ children, role }) {
    const { user } = useAuth()

    if (!user) return <Navigate to="/login" replace />
    if (role && user.role !== role) return <Navigate to="/" replace />

    return <Fragment key={user._id ?? user.id}>{children}</Fragment>
}

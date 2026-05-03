import axios, { AxiosInstance } from "axios"

const openRouterBaseUrl =
    import.meta.env.VITE_OPENROUTER_API_URL || "https://openrouter.ai/api/v1"
const openRouterApiKey = import.meta.env.VITE_OPENROUTER_API_KEY

const headers: Record<string, string> = {
    "Content-Type": "application/json",
}

if (openRouterApiKey) {
    headers.Authorization = `Bearer ${openRouterApiKey}`
}

const instance: AxiosInstance = axios.create({
    baseURL: openRouterBaseUrl,
    headers,
})

export default instance

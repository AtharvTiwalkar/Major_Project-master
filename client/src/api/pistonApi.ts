import axios, { AxiosInstance } from "axios"

const wandboxBaseUrl = "https://wandbox.org/api/compile.json"

const instance: AxiosInstance = axios.create({
    baseURL: wandboxBaseUrl,
    headers: {
        "Content-Type": "application/json",
    },
    timeout: 30000,
})

export default instance
export { wandboxBaseUrl }

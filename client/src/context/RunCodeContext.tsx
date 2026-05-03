import axios from "axios"
import { Language, RunContext as RunContextType } from "@/types/run"
import {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useState,
} from "react"
import toast from "react-hot-toast"
import { useFileSystem } from "./FileContext"

const RunCodeContext = createContext<RunContextType | null>(null)

export const useRunCode = () => {
    const context = useContext(RunCodeContext)
    if (context === null) {
        throw new Error(
            "useRunCode must be used within a RunCodeContextProvider",
        )
    }
    return context
}

const RunCodeContextProvider = ({ children }: { children: ReactNode }) => {
    const { activeFile } = useFileSystem()
    const [input, setInput] = useState<string>("")
    const [output, setOutput] = useState<string>("")
    const [isRunning, setIsRunning] = useState<boolean>(false)
    const [supportedLanguages, setSupportedLanguages] = useState<Language[]>([])
    const [selectedLanguage, setSelectedLanguage] = useState<Language>({
        id: 63,
        name: "JavaScript",
        version: "",
        aliases: [],
    })

    useEffect(() => {
        const fetchSupportedLanguages = async () => {
            try {
                const response = await axios.get("https://wandbox.org/api/list.json")
                const formattedLanguages = response.data
                    .map((lang: any, index: number) => ({
                        id: index,
                        name: `${lang.name} (${lang.language || "Unknown"})`,
                        version: lang.version || "",
                        aliases: lang.aliases || [],
                        language: lang.name, // This is the COMPILER ID for Wandbox API
                    }))
                    .filter((lang: any) => lang.name && lang.language)
                setSupportedLanguages(formattedLanguages)
                if (formattedLanguages.length > 0) {
                    setSelectedLanguage(formattedLanguages[0])
                }
            } catch (error: unknown) {
                toast.error("Failed to fetch supported languages")
                if (error && typeof error === 'object' && 'response' in error) {
                    const axiosError = error as { response?: { status?: number; data?: unknown } }
                    console.error(axiosError.response?.status, axiosError.response?.data)
                }
            }
        }

        fetchSupportedLanguages()
    }, [])

    // Set the selected language based on the file extension
    useEffect(() => {
        if (supportedLanguages.length === 0 || !activeFile?.name) return

        const extension = activeFile.name.split(".").pop()?.toLowerCase() || ""
        const extensionMap: { [key: string]: string } = {
            js: "JavaScript",
            ts: "TypeScript",
            py: "Python3",
            java: "Java",
            cpp: "C++",
            c: "C",
            go: "Go",
            rb: "Ruby",
            php: "PHP",
            rs: "Rust",
            swift: "Swift",
            kotlin: "Kotlin",
        }

        const targetLanguage = extensionMap[extension]
        if (targetLanguage) {
            const language = supportedLanguages.find((lang) =>
                lang.name.toLowerCase().includes(targetLanguage.toLowerCase())
            )
            if (language) setSelectedLanguage(language)
        }
    }, [activeFile?.name, supportedLanguages])

    const runCode = async () => {
        try {
            if (!selectedLanguage?.name) {
                return toast.error("Please select a language to run the code")
            } else if (!activeFile) {
                return toast.error("Please open a file to run the code")
            }

            toast.loading("Running code...")
            setIsRunning(true)

            // Use the language ID (compiler name from Wandbox)
            const compilerId = selectedLanguage.language || selectedLanguage.name

            // Prepare Wandbox payload
            const payload = {
                compiler: compilerId,
                code: activeFile.content,
                options: "",
                stdin: input || "",
            }

            console.log("Executing code with Wandbox:", { compilerId, payload })

            // Execute code via Wandbox
            const response = await axios.post("https://wandbox.org/api/compile.json", payload, {
                timeout: 30000,
            })

            console.log("Wandbox response:", response.data)

            // Handle response - Wandbox may return stdout, stderr, or error fields
            const output =
                response.data.program_output ||
                response.data.program_error ||
                response.data.compiler_error ||
                response.data.compiler_output ||
                "No output"

            setOutput(output)
            setIsRunning(false)
            toast.dismiss()
        } catch (error: unknown) {
            setIsRunning(false)
            toast.dismiss()

            const axiosError = error as { response?: { status?: number; data?: any }; message?: string }

            console.error("Wandbox error:", axiosError.response?.data || axiosError.message)

            if (axiosError.message?.includes("timeout")) {
                toast.error("Code execution timeout. Please try again.")
                return
            }

            if (axiosError.response?.status === 400) {
                toast.error("Bad request - compiler may not be available")
                return
            }

            toast.error("Failed to run the code")
        }
    }

    return (
        <RunCodeContext.Provider
            value={{
                setInput,
                output,
                isRunning,
                supportedLanguages,
                selectedLanguage,
                setSelectedLanguage,
                runCode,
            }}
        >
            {children}
        </RunCodeContext.Provider>
    )
}

export { RunCodeContextProvider }
export default RunCodeContext

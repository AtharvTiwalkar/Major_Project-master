import { ICopilotContext } from "@/types/copilot"
import { createContext, ReactNode, useContext, useState } from "react"
import toast from "react-hot-toast"
import axiosInstance from "../api/pollinationsApi"

const CopilotContext = createContext<ICopilotContext | null>(null)

// Hook to access Copilot context
export const useCopilot = () => {
    const context = useContext(CopilotContext)
    if (!context) {
        throw new Error(
            "useCopilot must be used within a CopilotContextProvider"
        )
    }
    return context
}

const CopilotContextProvider = ({ children }: { children: ReactNode }) => {
    const [input, setInput] = useState<string>("")
    const [output, setOutput] = useState<string>("")
    const [isRunning, setIsRunning] = useState<boolean>(false)
    const openRouterApiKey = import.meta.env.VITE_OPENROUTER_API_KEY

    const generateCode = async () => {
        if (!openRouterApiKey) {
            toast.error(
                "Missing OpenRouter API key. Set VITE_OPENROUTER_API_KEY in .env"
            )
            return
        }

        if (!input.trim()) {
            toast.error("Please write a prompt")
            return
        }

        try {
            setIsRunning(true)
            toast.loading("Generating code...")

            const response = await axiosInstance.post("/chat/completions", {
                model:
                    import.meta.env.VITE_COPILOT_MODEL || "gpt-4o-mini",
                messages: [
                    {
                        role: "system",
                        content:
                            "You are an AI coding copilot for a collaborative coding platform called Code Sync. Generate code only. Do not explain anything. Return code formatted in markdown."
                    },
                    {
                        role: "user",
                        content: input
                    }
                ]
            })

            console.log("DeepSeek Response:", response.data)

            const code =
                response.data?.choices?.[0]?.message?.content || ""

            if (code) {
                setOutput(code)
                toast.success("Code generated successfully")
            } else {
                toast.error("No code generated")
            }
        } catch (error) {
            console.error("Code generation error:", error)
            toast.error("Failed to generate code")
        } finally {
            setIsRunning(false)
            toast.dismiss()
        }
    }

    return (
        <CopilotContext.Provider
            value={{
                setInput,
                output,
                isRunning,
                generateCode,
            }}
        >
            {children}
        </CopilotContext.Provider>
    )
}

export { CopilotContextProvider }
export default CopilotContext

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.jsx"
import "./styles/base.css"
import "./styles/chat.css"

const rootElement = document.getElementById("root")

createRoot(rootElement).render(
   <StrictMode>
      <App />
   </StrictMode>,
)

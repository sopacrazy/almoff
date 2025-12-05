// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { ChakraProvider } from "@chakra-ui/react";
import App from "./App";

// ✅ Importa o AuthProvider
import { AuthProvider } from "../context/AuthContext";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ChakraProvider>
      <AuthProvider>
        {" "}
        {/* ⬅️ Adiciona aqui o contexto global */}
        <App />
      </AuthProvider>
    </ChakraProvider>
  </React.StrictMode>
);

import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Box } from "@chakra-ui/react";
import TopBar from "./components/TopBar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import GestorPage from "./pages/GestorPage";
import UsuarioPage from "./pages/UsuarioPage";
import LoginPage from "./pages/LoginPage";

const App = () => {
  return (
    <Router>
      <Box minHeight="100vh" display="flex" flexDirection="column">
        <TopBar />

        {/* Conteúdo principal que se adapta e empurra o footer */}
        <Box flex="1">
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/gestor" element={<GestorPage />} />
            <Route path="/usuario" element={<UsuarioPage />} />
          </Routes>
        </Box>

        <Footer />
      </Box>
    </Router>
  );
};

export default App;

// components/TopBar.jsx
import {
  Box,
  Flex,
  Button,
  Text, 
  Avatar,
  HStack,
  Container,
  Image,
  Link,
  useColorModeValue,
  Spacer,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverArrow,
  PopoverBody,
} from "@chakra-ui/react";
import { useContext } from "react";
import { AuthContext } from "../../context/AuthContext";
// 🆕 Importado useLocation para checar a rota
import { useNavigate, useLocation } from "react-router-dom"; 
import { motion } from "framer-motion"; 

const MotionButton = motion(Button);

const TopBar = () => {
  const { usuario, setUsuario } = useContext(AuthContext);
  const navigate = useNavigate();
  // 🆕 Hook para obter a rota atual
  const location = useLocation(); 

  const handleLogout = () => {
    localStorage.removeItem("usuario");
    localStorage.removeItem("token");
    setUsuario(null);
    navigate("/");
  };

  // 🛑 LÓGICA PARA ESCONDER: Se a rota atual for a raiz ('/'), não renderiza nada.
  const isLoginPage = location.pathname === '/'; 
  if (isLoginPage) {
    return null;
  }

  // Cores e Estilos Temáticos baseados na imagem de exemplo
  const mainBg = "#0a4141ff"; // Cinza/Azul Escuro
  const highlightColor = "#49ac75ff"; // Ciano/Turquesa Vibrante
  const textColor = "white"; 
  const shadowGlow = "0 0 10px rgba(24, 209, 0, 0.6)"; // Dando brilho ao logo ciano

  return (
    <Box
      bg={mainBg}
      color={textColor}
      py={0} 
      px={0}
      shadow="xl" 
      position="sticky"
      top="0"
      zIndex="sticky"
      borderBottom="none" 
    >
      <Container maxW="8xl" px={0} py={2}>
        <Flex align="center" justify="space-between" height="50px"> 

          {/* 1. Lado Esquerdo: Logo e Nome da Empresa (Estilo "BRAND ART") */}
          <HStack spacing={4} pl={20}>
            <Image
              src="/logo.png"
              alt="Logo Fort Fruit"
              height="60px"
              objectFit="contain"
              // Cor do logo original 'Fort Fruit' será mantida, mas a sombra dá o toque moderno
              filter={shadowGlow} 
              cursor="default" 
            />
          </HStack>

          <Spacer /> 

          {/* 2. Lado Direito: Nome do Usuário e Botão Sair (Integrado ao Design Geométrico) */}
          {usuario && (
            <Flex h="full" align="center">
              
              {/* Retângulo de Destaque para o Usuário e Botão (Simulando as barras inclinadas) */}
              <Box
                bg={highlightColor}
                color="gray.800"
                height="80px"
                px={70}
                mr={-10} // Puxa para a esquerda para manter a largura total
                clipPath="polygon(10% 0%, 100% 0%, 100% 100%, 0% 100%)" // Corte diagonal simulado
                display="flex"
                alignItems="center"
                zIndex={2} // Garante que esteja sobre o fundo
                pos="relative"
              >
                
                <HStack spacing={6} align="center">
                    <Text 
                        fontSize={{base: "sm", md: "lg"}} 
                        fontWeight="semibold" 
                        color="white" // Texto branco sobre o fundo ciano
                        // Adicionando um sub-fundo para o texto para dar a impressão de profundidade
                        bg="rgba(0, 0, 0, 0.2)"
                        px={3}
                        py={1}
                        borderRadius="md"
                    >
                        Olá, {usuario.nome?.split(' ')[0] || usuario.setor}
                    </Text>
                  
                    {/* Botão Sair - Agora mais escuro para contrastar com o ciano */}
                    <MotionButton
                        size="sm"
                        colorScheme="gray" // Cor de fundo mais escura para contraste
                        bg="gray.700" 
                        color={textColor}
                        variant="solid"
                        px={6}
                        _hover={{ bg: "gray.600", shadow: "md" }} 
                        onClick={handleLogout}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        Sair
                    </MotionButton>
                </HStack>
              </Box>
            </Flex>
          )}
        </Flex>
      </Container>
    </Box>
  );
};

export default TopBar;
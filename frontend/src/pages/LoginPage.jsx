// src/pages/LoginPage.jsx
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  Heading,
  VStack,
  useToast,
  Flex, 
  Text, 
  Image,
  // 🆕 NOVOS IMPORTS CHAKRA UI
  InputGroup,
  InputRightElement,
  IconButton,
} from "@chakra-ui/react";
import { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
// 🆕 NOVOS ÍCONES
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons'; 


const LoginPage = () => {
  const [usuarioInput, setUsuarioInput] = useState(""); 
  const [senha, setSenha] = useState("");
  const toast = useToast();
  const navigate = useNavigate();
  const { setUsuario } = useContext(AuthContext); 
  const API_URL = import.meta.env.VITE_API_URL;
  
  // 🆕 NOVO STATE: para controlar se a senha é visível
  const [showPassword, setShowPassword] = useState(false);
  const handleShowClick = () => setShowPassword(!showPassword);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("usuario"));
    if (user) {
      if (user.tipo === "gestor") {
        navigate("/gestor");
      } else {
        navigate("/usuario");
      }
    }
  }, [navigate]);

  const handleLogin = async () => {
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: usuarioInput, password: senha }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.erro || "Erro ao fazer login"); 
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("usuario", JSON.stringify(data.user));
      setUsuario(data.user); 

      toast({
        title: "Login realizado",
        description: `Bem-vindo, ${data.user.setor}`, 
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      // 💡 LÓGICA ATUALIZADA: Verifica o novo campo 'papel'
      if (data.user.papel === "ADMINISTRADOR") { 
          // Redireciona para o Painel do Gestor
        navigate("/gestor");
      } else {
          // Redireciona para a página do Usuário Comum
        navigate("/usuario");
      }
      
    } catch (err) {
      toast({
        title: "Erro",
        description: err.message,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  return (
    <Box
      minH="100vh"
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      // 🖼️ ALTERAÇÃO AQUI: Fundo com Imagem
      // Como a imagem está na pasta public, usamos direto '/almo.jpg'
      bgImage="url('/almo.jpg')" 
      bgSize="cover"      // Faz a imagem cobrir toda a tela
      bgPosition="center" // Centraliza a imagem
      bgRepeat="no-repeat"
      px={4}
    >
      <Box
        bg="white"
        p={8}
        borderRadius="xl" 
        boxShadow="2xl" // Aumentei um pouco a sombra para destacar mais do fundo
        w="full"
        maxW="sm"
        as="form"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          handleLogin();
        }}
      >
        {/* LOGO E MENSAGEM DE BOAS-VINDAS */}
        <Box textAlign="center" mb={8}>
            {/* LOGO REAL: Usando o caminho da pasta public */}
            <Image 
                src="/logo3.jpg" 
                alt="Logo Sistema Almoxarifado" 
                maxW="80%" 
                h="auto"
                mx="auto"
                mb={4}
            />

            <Heading size="md" mb={2} fontWeight="bold">
                Bem-vindo ao Sistema de Almoxarifado
            </Heading>
        </Box>

        <VStack spacing={6}>
          <FormControl>
            <FormLabel>Usuário</FormLabel>
            <Input
              type="text"
              value={usuarioInput}
              onChange={(e) => setUsuarioInput(e.target.value)}
              placeholder="Digite seu usuário"
              size="lg"
              borderColor="blue.400"
              borderWidth="2px"
              autoComplete="off"
            />
          </FormControl>

          <FormControl>
            <FormLabel>Senha</FormLabel>
            {/* 🆕 INPUT GROUP COM BOTÃO DE VISUALIZAÇÃO */}
            <InputGroup size="lg">
                <Input
                    // 💡 Alterna entre 'text' e 'password'
                    type={showPassword ? "text" : "password"} 
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                    placeholder="Digite sua senha"
                    // Removido o borderWidth e borderColor para usar o default,
                    // mas mantivemos o size="lg" para o visual maior.
                    autoComplete="new-password"
                />
                <InputRightElement width="4.5rem">
                    <IconButton
                        h="1.75rem"
                        size="sm"
                        onClick={handleShowClick}
                        aria-label={showPassword ? 'Esconder Senha' : 'Mostrar Senha'}
                        // 💡 Alterna o ícone
                        icon={showPassword ? <ViewOffIcon /> : <ViewIcon />}
                        variant="ghost"
                        colorScheme="gray"
                    />
                </InputRightElement>
            </InputGroup>
          </FormControl>

          <Button colorScheme="blue" w="full" size="lg" type="submit">
            ENTRAR
          </Button>
        </VStack>
      </Box>
    </Box>
  );
};

export default LoginPage;
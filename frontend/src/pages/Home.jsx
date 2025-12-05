import {
  Box,
  Button,
  Flex,
  Heading,
  Text,
  SimpleGrid,
  Card,
  CardHeader,
  CardBody,
  Stat,
  StatLabel,
  StatNumber,
  Icon,
} from "@chakra-ui/react";
import { useNavigate } from "react-router-dom";
import {
  FaBoxOpen,
  FaClipboardList,
  FaExclamationTriangle,
} from "react-icons/fa";

const Home = () => {
  const navigate = useNavigate();

  // Indicadores mock
  const totalPendentes = 5;
  const estoqueCritico = 3;
  const totalSolicitacoes = 12;

  return (
    <Box maxW="6xl" mx="auto" mt={10} px={4}>
      <Heading size="lg" mb={2}>
        Bem-vindo ao Almoxarifado
      </Heading>
      <Text color="gray.600" mb={8}>
        Aqui você pode solicitar materiais ou gerenciar o estoque.
      </Text>

      {/* Acessos principais */}
      <SimpleGrid columns={[1, 2]} spacing={6}>
        <Card borderWidth="1px" borderRadius="lg" shadow="sm">
          <CardHeader>
            <Flex align="center" gap={3}>
              <Icon as={FaBoxOpen} boxSize={6} color="blue.500" />
              <Heading size="md">Solicitação de Produto</Heading>
            </Flex>
          </CardHeader>
          <CardBody>
            <Text mb={4}>
              Página para usuários solicitarem materiais ao almoxarifado.
            </Text>
            <Button colorScheme="blue" onClick={() => navigate("/usuario")}>
              Acessar
            </Button>
          </CardBody>
        </Card>

        <Card borderWidth="1px" borderRadius="lg" shadow="sm">
          <CardHeader>
            <Flex align="center" gap={3}>
              <Icon as={FaClipboardList} boxSize={6} color="green.600" />
              <Heading size="md">Painel do Gestor</Heading>
            </Flex>
          </CardHeader>
          <CardBody>
            <Text mb={4}>
              Gerencie solicitações, aprove ou reprove pedidos e acompanhe o
              estoque.
            </Text>
            <Button colorScheme="green" onClick={() => navigate("/gestor")}>
              Acessar
            </Button>
          </CardBody>
        </Card>
      </SimpleGrid>
    </Box>
  );
};

export default Home;

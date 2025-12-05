import {
  Box,
  Heading,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  Spinner,
  useDisclosure,
  Text,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Button,
  Badge,
  Flex,
  SimpleGrid,
  Card,
  CardBody, 
  Stat,
  StatLabel,
  StatNumber,
  Icon,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  useToast,
  Input,
  NumberInput,
  NumberInputField,
  ModalHeader,
  ModalCloseButton,
  FormControl,
  FormLabel,
  IconButton,
  Select,
  Menu, 
  MenuButton, 
  MenuList, 
  MenuItem, 
  Textarea,
  Image,
  Grid,
  InputGroup, // Importado para o ajuste visual
  InputRightAddon // Importado para o ajuste visual
} from "@chakra-ui/react";

// ÍCONES
import { FaChevronDown, FaFileImage, FaClipboardList, FaCheckCircle, FaBoxOpen, FaChartPie, FaTimesCircle, FaExclamationTriangle } from "react-icons/fa"; 
import { IoDocumentText } from "react-icons/io5"; 
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react"; 
import axios from "axios";
import { AddIcon, DeleteIcon, ViewIcon } from "@chakra-ui/icons";

// IMPORTS DO RECHARTS
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts";

const frasesEngracadas = [
  "🔄 Abastecendo o almoxarifado...",
  "📦 Lançando compras secretas...",
  "📊 Conferindo se o grampo foi estocado!",
  "🧃 Procurando o suco perdido na prateleira...",
  "🛒 Atualizando o estoque e dados!",
];

// LISTA DE SETORES
const todosOsSetoresDisponiveis = [
    "FATURAMENTO",
    "OCORRÊNCIAS",
    "FROTA",
    "ESTOQUE",
    "CONFERENTE OVO",
    "CONFERENTE DEPOSITO",
    "CONFERENTE CD",
    "BEM PRA GENTE",
    "COMERCIAL",
    "FINANCEIRO (A RECEBER)",
    "FINANCEIRO ( A PAGAR)",
    "T.I",
    "CONTROLADORIA",
    "RH",
    "CONTABILIDADE",
    "COMPRAS",
    "LOJA",
    "P1",
    "P2 (TORRES)",
    "BTF",
    "BALANÇA",
];

// Componente Visual para Cards do Dashboard
const StatCardModerno = ({ titulo, valor, subtitulo, icon, cor }) => (
  <Card bg="white" shadow="lg" borderRadius="xl" borderLeft="4px solid" borderColor={`${cor}.500`}>
    <CardBody>
      <Flex justifyContent="space-between" alignItems="center">
        <Box>
          <Text fontSize="sm" fontWeight="bold" color="gray.500" textTransform="uppercase">
            {titulo}
          </Text>
          <Text fontSize="3xl" fontWeight="800" color="gray.700">
            {valor}
          </Text>
          {subtitulo && <Text fontSize="xs" color="gray.400">{subtitulo}</Text>}
        </Box>
        <Box p={3} bg={`${cor}.50`} borderRadius="full">
          <Icon as={icon} w={6} h={6} color={`${cor}.500`} />
        </Box>
      </Flex>
    </CardBody>
  </Card>
);

// =========================================================================
// COMPONENTE: CADASTRO DE USUÁRIO POR SETOR
// =========================================================================
const CadastroUsuarioSetor = ({ setores, API, toast }) => {
    const [setor, setSetor] = useState("");
    const [senha, setSenha] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const handleCadastro = async () => {
        if (!setor || !senha) {
            toast({
                title: "Erro",
                description: "Preencha o setor e a senha.",
                status: "warning",
                duration: 3000,
                isClosable: true,
            });
            return;
        }

        if (senha.length < 6) {
             toast({
                title: "Erro",
                description: "A senha deve ter pelo menos 6 caracteres.",
                status: "warning",
                duration: 3000,
                isClosable: true,
            });
            return;
        }

        setIsLoading(true);

        try {
            await axios.post(`${API}/api/auth/register-sector`, {
                setor: setor,
                senha: senha,
            });

            toast({
                title: "Sucesso",
                description: `Setor "${setor}" cadastrado com sucesso.`,
                status: "success",
                duration: 3000,
                isClosable: true,
            });

            setSetor("");
            setSenha("");
        } catch (err) {
            console.error("Erro no cadastro:", err);
            toast({
                title: "Erro no Cadastro",
                description: err.response?.data?.erro || "Não foi possível cadastrar o setor.",
                status: "error",
                duration: 4000,
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Box p={6} maxW="md" borderWidth="1px" borderRadius="lg" bg="white">
            <Heading size="lg" mb={6}>Cadastrar Acesso de Setor</Heading>
            <FormControl id="setor" mb={4} isRequired>
                <FormLabel>Setor / Login</FormLabel>
                <Input
                    as="select"
                    placeholder="Selecione o Setor"
                    value={setor}
                    onChange={(e) => setSetor(e.target.value)}
                >
                    <option value="" disabled>Selecione um setor...</option>
                    {setores.map((s) => (
                        <option key={s} value={s}>{s}</option>
                    ))}
                </Input>
            </FormControl>
            <FormControl id="senha" mb={6} isRequired>
                <FormLabel>Senha</FormLabel>
                <Input
                    type="password"
                    placeholder="Defina uma senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                />
            </FormControl>
            <Button
                colorScheme="blue"
                onClick={handleCadastro}
                isLoading={isLoading}
                width="full"
            >
                Cadastrar Usuário
            </Button>
        </Box>
    );
};
// =========================================================================
// 🔚 FIM DO COMPONENTE
// =========================================================================

const GestorPage = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const API = import.meta.env.VITE_API_URL;

  const [estoque, setEstoque] = useState([]);
  const [solicitacoes, setSolicitacoes] = useState([]);
  const [isModalAberto, setModalAberto] = useState(false);
  const [observacao, setObservacao] = useState("");
  const [itemSelecionado, setItemSelecionado] = useState(null);
  const [abaAtiva, setAbaAtiva] = useState(0);

  const {
    isOpen: isModalAdicionarOpen,
    onOpen: onModalAdicionarOpen,
    onClose: onModalAdicionarClose,
  } = useDisclosure();

  const { 
    isOpen: isAnexoOpen, 
    onOpen: onAnexoOpen, 
    onClose: onAnexoClose 
  } = useDisclosure();

  const [produtoSelecionado, setProdutoSelecionado] = useState(null);
  const [quantidadeAdicionar, setQuantidadeAdicionar] = useState(1);
  const [numeroManual, setNumeroManual] = useState("");
  const [listaProdutos, setListaProdutos] = useState([]);
  const [itens, setItens] = useState([]);
  const [produtoInput, setProdutoInput] = useState("");

  const [produtos, setProdutos] = useState([]);
  const [editando, setEditando] = useState(null); 
  const [filtroCriticoAtivo, setFiltroCriticoAtivo] = useState(false);

  const [itensSolicitacao, setItensSolicitacao] = useState([]);

  const formatarData = (data) => {
    const d = new Date(data);
    return d.toLocaleDateString("pt-BR");
  };

  const getUrlAnexo = (caminho) => {
    if (!caminho) return "";
    return `${API}/api/almoxarifado/anexos/${caminho}`;
  };

  const {
    isOpen: isModalAprovarOpen,
    onOpen: onModalAprovarOpen,
    onClose: onModalAprovarClose,
  } = useDisclosure();

  const [solicitacaoSelecionada, setSolicitacaoSelecionada] = useState(null);
  const [obsGestor, setObsGestor] = useState("");

  const [locaisDisponiveis, setLocaisDisponiveis] = useState([]);
  const [filtroLocal, setFiltroLocal] = useState(""); 
  const [filtroStatus, setFiltroStatus] = useState(""); 

  // Lógica de Filtro no Frontend
  const solicitacoesFiltradas = solicitacoes.filter((s) => {
    const localMatch = !filtroLocal || filtroLocal === "TODOS OS SETORES" || 
      s.local?.toUpperCase() === filtroLocal.toUpperCase();
    
    let statusMatch = true;
    if (filtroStatus) {
      const currentStatus = s.status?.toUpperCase();

      if (filtroStatus === "PARCIALMENTE ATENDIDO") {
        // Lógica existente: É Atendido E teve corte
        statusMatch = currentStatus === "ATENDIDO" && s.teve_corte;

      } else if (filtroStatus === "ATENDIDO") {
        // NOVA LÓGICA: É Atendido E NÃO teve corte (Atendido Total)
        statusMatch = currentStatus === "ATENDIDO" && !s.teve_corte;

      } else {
        // Outros casos (PENDENTE, RECUSADO, etc.)
        statusMatch = currentStatus === filtroStatus.toUpperCase();
      }
    }
    return localMatch && statusMatch;
  });

  const totalPendentes = solicitacoesFiltradas.filter(
    (s) => s.status?.toLowerCase() === "pendente"
  ).length;

  const totalAtendidas = solicitacoesFiltradas.filter(
    (s) => s.status?.toLowerCase() === "atendido"
  ).length;

  const totalSolicitacoes = solicitacoesFiltradas.length; 

  const corStatus = (solicitacao) => {
    const status = solicitacao.status?.toLowerCase();
    const teveCorte = solicitacao.teve_corte; 
    
    if (status === "pendente") return "red";
    if (teveCorte) return "yellow"; 
    if (status === "atendido") return "green";
    if (status === "recusado") return "red";
    return "gray";
  };

  const { isOpen, onOpen, onClose } = useDisclosure();
  const [fraseAtual, setFraseAtual] = useState(frasesEngracadas[0]);

  const [paginaAtual, setPaginaAtual] = useState(1);
  const itensPorPagina = 20;
  const [filtroDescricao, setFiltroDescricao] = useState("");

  const estoqueFiltrado = estoque.filter((prod) => {
    const filtroDescricaoMatch = prod.descricao
      .toLowerCase()
      .includes(filtroDescricao.toLowerCase());
    const filtroCriticoMatch = !filtroCriticoAtivo || prod.saldo <= prod.minimo;
    return filtroDescricaoMatch && filtroCriticoMatch;
  });

  const totalPaginas = Math.ceil(estoqueFiltrado.length / itensPorPagina);
  const inicio = (paginaAtual - 1) * itensPorPagina;
  const fim = inicio + itensPorPagina;
  const estoquePaginado = estoqueFiltrado.slice(inicio, fim);

  const buscarItensSolicitacao = async (id) => {
    try {
      const res = await axios.get(
        `${API}/api/almoxarifado/solicitacoes/${id}/itens`
      );
      setItensSolicitacao(res.data);
    } catch (err) {
      console.error("Erro ao buscar itens da solicitação:", err);
    }
  };

  const buscarProdutos = async (termo) => {
    if (termo.length < 2) {
      setListaProdutos([]);
      return;
    }
    try {
      const res = await axios.get(`${API}/api/produtos?termo=${termo}`);
      setListaProdutos(res.data.slice(0, 10));
    } catch (error) {
      console.error("Erro ao buscar produtos:", error);
    }
  };

  const handleLancarManual = async () => {
    try {
      await axios.post(`${API}/api/entrada-manual`, {
        numero: numeroManual,
        itens,
      });

      toast({
        title: "Entrada manual lançada com sucesso!",
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setEstoque((estoqueAtual) =>
        estoqueAtual.map((produto) => {
          const itemLançado = itens.find((i) => i.codigo === produto.codigo);
          if (itemLançado) {
            return {
              ...produto,
              entrada: Number(produto.entrada || 0) + itemLançado.quantidade,
              saldo: Number(produto.saldo || 0) + itemLançado.quantidade,
            };
          }
          return produto;
        })
      );

      setItens([]);
      setNumeroManual("");
      onModalAdicionarClose();
    } catch (err) {
      toast({
        title: "Erro ao lançar entrada",
        description: err.response?.data?.erro || "Erro inesperado.",
        status: "error",
        duration: 4000,
        isClosable: true,
      });
    }
  };

  useEffect(() => {
    if (solicitacaoSelecionada?.id) {
      buscarItensSolicitacao(solicitacaoSelecionada.id);
    }
  }, [solicitacaoSelecionada]);

  useEffect(() => {
    let interval;
    if (isOpen) {
      interval = setInterval(() => {
        const aleatoria =
          frasesEngracadas[Math.floor(Math.random() * frasesEngracadas.length)];
        setFraseAtual(aleatoria);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [isOpen]);

  const carregarProdutos = async () => {
    try {
      const url = `${API}/api/almoxarifado/produtos`;
      const { data } = await axios.get(url);
      setEstoque(data); 
    } catch (err) {
      console.error("Erro ao carregar produtos:", err);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os produtos.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const carregarLocaisDisponiveis = async () => {
    const setoresFixos = todosOsSetoresDisponiveis; 
    try {
        const response = await axios.get(`${API}/api/almoxarifado/solicitacoes/locais`);
        const locaisDoDB = response.data.map(item => item.local?.toUpperCase()).filter(l => l);
        const setLocais = new Set(locaisDoDB);
        setoresFixos.forEach(setor => setLocais.add(setor.toUpperCase()));
        let locaisFinais = Array.from(setLocais).sort();
        setLocaisDisponiveis(locaisFinais);
    } catch (error) {
        console.error("Erro ao carregar locais:", error);
        const locaisFallback = ["TODOS OS SETORES", ...setoresFixos].sort((a, b) => {
            if (a === "TODOS OS SETORES") return -1;
            if (b === "TODOS OS SETORES") return 1;
            return a.localeCompare(b);
        });
        setLocaisDisponiveis(locaisFallback);
    }
  };

  const carregarSolicitacoes = async () => {
    try {
        setSolicitacoes([]); 
        let url = `${API}/api/almoxarifado/solicitacoes`;
        console.log("URL de busca:", url);
        const { data } = await axios.get(url);
        setSolicitacoes(data); 
    } catch (error) {
        console.error("Erro ao carregar solicitações:", error);
        toast({
            title: "Erro ao carregar solicitações",
            description: "Tente novamente mais tarde",
            status: "error",
            isClosable: true,
        });
    }
  };

  useEffect(() => {
    carregarProdutos();
    carregarLocaisDisponiveis(); 
    carregarSolicitacoes(); 
  }, []);

  const onCloseModal = () => {
    setItemSelecionado(null);
    setItensSolicitacao([]);
    setObservacao("");
    onClose(); 
  };

  const fecharModalAprovar = () => {
    setSolicitacaoSelecionada(null); 
    setItensSolicitacao([]); 
    setObsGestor(""); 
    onModalAprovarClose(); 
  };

  const handleConfirmarStatus = async (novoStatus) => {
    try {
      const tituloToast = novoStatus === "ATENDIDO"
        ? "Solicitação atendida com sucesso."
        : "Solicitação recusada com sucesso.";

      await axios.patch(
        `${API}/api/almoxarifado/almo-solicitacoes/${solicitacaoSelecionada.id}/aprovar`,
        {
          status: novoStatus,
          obs_gestor: obsGestor,
          itens: itensSolicitacao, 
        }
      );

      toast({
        title: tituloToast,
        status: "success",
        duration: 3000,
        isClosable: true,
      });

      setModalAberto(false); 
      fecharModalAprovar(); 

      await carregarSolicitacoes(); 
      
      if (novoStatus === "ATENDIDO") {
        await carregarProdutos();
      }
    } catch (err) {
      console.error(`Erro ao ${novoStatus.toLowerCase()} solicitação:`, err);
      toast({
        title: `Erro ao processar solicitação.`,
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const atualizarEstoqueCritico = async (codigo, novoValor) => {
    try {
      await axios.put(
        `${API}/api/almoxarifado/produtos/${codigo}/estoque-critico`,
        {
          estoque_critico: parseFloat(novoValor),
        }
      );

      setProdutos((prev) =>
        prev.map((p) =>
          p.codigo === codigo
            ? { ...p, estoque_critico: parseFloat(novoValor) }
            : p
        )
      );

      setEditando(null); 
      toast({
        title: "Estoque crítico atualizado!",
        status: "success",
        duration: 2000,
        isClosable: true,
      });
    } catch (err) {
      toast({
        title: "Erro ao atualizar",
        description: "Verifique sua conexão",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const handleMinChange = (index, value) => {
    const novoEstoque = [...estoque];
    novoEstoque[index].minimo = Number(value);
    setEstoque(novoEstoque);
  };

  // 🆕 FUNÇÃO PARA EDITAR O SALDO LOCALMENTE (ENQUANTO DIGITA)
  const handleSaldoChange = (index, value) => {
    // Calculamos o índice real no array 'estoque' baseado na paginação
    const realIndex = inicio + index;
    const novoEstoque = [...estoque];
    // Salvamos o valor digitado numa propriedade temporária 'saldo_manual'
    novoEstoque[realIndex].saldo_manual = value; 
    setEstoque(novoEstoque);
  };

  const handleAtualizarEstoque = async () => {
    onOpen(); 
    try {
      // 🚨 CORREÇÃO AQUI: Adicionamos ?t=${Date.now()} para forçar o navegador
      // a entender que é uma requisição nova e não usar o cache (304).
      const res = await axios.get(`${API}/api/importar-entradas?t=${Date.now()}`);

      toast({
        title: "Estoque atualizado",
        description: `${res.data.totalProdutosNovos} produto(s) novo(s), ${res.data.totalNotasProcessadas} nota(s) processada(s), ${res.data.totalEntradas} item(ns) adicionados ao saldo.`,
        status: "success",
        duration: 5000,
        isClosable: true,
      });

      // Aqui adicionamos o timestamp também, só por garantia
      const { data } = await axios.get(`${API}/api/almoxarifado/produtos?t=${Date.now()}`);

      setEstoque((estoqueAnterior) => {
        const estoqueComMinimo = data.map((itemNovo) => {
          const itemAntigo = estoqueAnterior.find(
            (itemAnt) => itemAnt.codigo === itemNovo.codigo
          );
          return {
            ...itemNovo,
            minimo: itemAntigo?.minimo ?? 10,
          };
        });
        return estoqueComMinimo;
      });
    } catch (err) {
      console.error(err); // Bom para ver erros no console do navegador (F12)
      toast({
        title: "Erro ao atualizar",
        description: "Não foi possível importar os dados.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      onClose(); 
    }
  };

  const removerItemSolicitacao = (index) => {
    const novaLista = itensSolicitacao.map((item, i) => {
        if (i === index) {
            return { ...item, quantidade: 0 };
        }
        return item;
    });
    setItensSolicitacao(novaLista);
    toast({
        title: "Item Marcado para Exclusão",
        description: "A quantidade foi zerada. Confirme o pedido para registrar a exclusão.",
        status: "warning",
        duration: 3000,
        isClosable: true,
    });
  };

  const atualizarQuantidadeItem = (index, valorString) => {
    const novaLista = [...itensSolicitacao];
    novaLista[index].quantidade = Number(valorString);
    setItensSolicitacao(novaLista);
  };

  // 📊 CÁLCULOS DO DASHBOARD
  const calcularDashboard = () => {
    const total = solicitacoes.length;
    const pendentes = solicitacoes.filter(s => s.status === 'PENDENTE').length;
    const recusados = solicitacoes.filter(s => s.status === 'RECUSADO').length;
    const atendidosParcial = solicitacoes.filter(s => s.status === 'ATENDIDO' && s.teve_corte).length;
    const atendidosTotal = solicitacoes.filter(s => s.status === 'ATENDIDO' && !s.teve_corte).length;

    return {
      total,
      pendentes,
      recusados,
      atendidosParcial,
      atendidosTotal,
      percPendente: total > 0 ? (pendentes / total) * 100 : 0,
      percRecusado: total > 0 ? (recusados / total) * 100 : 0,
      percParcial: total > 0 ? (atendidosParcial / total) * 100 : 0,
      percTotal: total > 0 ? (atendidosTotal / total) * 100 : 0,
    };
  };

  const dadosDash = calcularDashboard();

  // =====================================================================
  // 📈 PREPARAÇÃO DE DADOS PARA OS GRÁFICOS
  // =====================================================================
  
  // 1. DADOS PARA O GRÁFICO DE STATUS (DONUT)
  const dadosGraficoStatus = [
    { name: 'Atendidos', value: dadosDash.atendidosTotal, color: '#48BB78' }, // Verde
    { name: 'Parciais', value: dadosDash.atendidosParcial, color: '#4299E1' }, // Azul
    { name: 'Pendentes', value: dadosDash.pendentes, color: '#ED8936' }, // Laranja
    { name: 'Recusados', value: dadosDash.recusados, color: '#F56565' }, // Vermelho
  ].filter(d => d.value > 0);

  // 2. DADOS PARA O GRÁFICO DE BARRAS (TOP 5 SETORES)
  const solicitacoesPorSetor = solicitacoes.reduce((acc, curr) => {
    const local = curr.local || "NÃO DEFINIDO";
    acc[local] = (acc[local] || 0) + 1;
    return acc;
  }, {});
  
  const dadosGraficoBarras = Object.keys(solicitacoesPorSetor)
    .map(key => ({ name: key, solicitacoes: solicitacoesPorSetor[key] }))
    .sort((a, b) => b.solicitacoes - a.solicitacoes)
    .slice(0, 5);

  // 🆕 3. DADOS PARA TOP 10 PRODUTOS (Baseado no Estoque - Saída)
  // Como não temos acesso aos itens das solicitações individualmente sem carregar um a um,
  // usamos a "saida" acumulada no objeto de estoque para mostrar os mais pedidos/movimentados.
  const dadosTopProdutos = estoque
    .map(p => ({
        name: p.descricao,
        saida: Number(p.saida) || 0 // Garante que é número
    }))
    .sort((a, b) => b.saida - a.saida) // Ordena do maior para o menor
    .slice(0, 10); // Pega os 10 primeiros

    // 🧠 LÓGICA INTELIGENTE DE CRÍTICOS
  // 1. Filtra só quem está abaixo do mínimo
  // 2. Ordena quem tem MAIS SAÍDA primeiro (Itens de alto giro)
  // 3. Pega os top 10
  const top10Criticos = estoque
    .filter((prod) => {
      const saldo = Number(prod.saldo) || 0;
      const minimo = Number(prod.minimo) || 0;
      // Só entra se o saldo for menor ou igual ao mínimo
      return saldo <= minimo;
    })
    .sort((a, b) => {
      const saidaA = Number(a.saida) || 0;
      const saidaB = Number(b.saida) || 0;
      // Ordena do maior para o menor baseado na saída (consumo)
      return saidaB - saidaA;
    })
    .slice(0, 10);

  // 👆 FIM DA LÓGICA NOVA 👆

  // =====================================================================

  return (
    <Box maxW="6xl" mx="auto" p={6}>
      <Flex justify="space-between" align="center" mb={4}>
        <Heading size="lg">Painel do Gestor</Heading>
      </Flex>

      <Tabs
        isFitted
        variant="unstyled"
        index={abaAtiva}
        onChange={(index) => setAbaAtiva(index)}
      >
        <TabList 
             mb={4} 
             bg="white" 
             borderBottom="1px solid" 
             borderColor="gray.200"
             borderRadius="md"
        >
          {/* ABA DASHBOARD */}
          <Tab
               fontWeight="semibold"
               color="gray.600"
               _selected={{ 
                   color: "white", 
                   bg: "purple.500",
                   shadow: "md",
                   borderRadius: "md",
                   borderBottom: "2px solid" 
               }}
               _hover={{ bg: "gray.100" }}
          >
             <Icon as={FaChartPie} mr={2} /> Dashboard
          </Tab>

          {/* ABA PAINEL GESTOR */}
          <Tab
               fontWeight="semibold"
               color="gray.600"
               _selected={{ 
                   color: "white", 
                   bg: "green.500", 
                   shadow: "md",
                   borderRadius: "md",
                   borderBottom: "2px solid" 
               }}
               _hover={{ bg: "gray.100" }}
          >
              <Icon as={FaClipboardList} mr={2} /> Painel do Gestor
          </Tab>
          
          <Tab
               fontWeight="semibold"
               color="gray.600"
               _selected={{ 
                   color: "white", 
                   bg: "green.500", 
                   shadow: "md",
                   borderRadius: "md",
                   borderBottom: "2px solid" 
               }}
               _hover={{ bg: "gray.100" }}
          >
             <Icon as={FaBoxOpen} mr={2} /> Estoque
          </Tab>
          <Tab
               fontWeight="semibold"
               color="gray.600"
               _selected={{ 
                   color: "white", 
                   bg: "green.500", 
                   shadow: "md",
                   borderRadius: "md",
                   borderBottom: "2px solid" 
               }}
               _hover={{ bg: "gray.100" }}
          >
             Configuração
          </Tab>
        </TabList>

        <TabPanels>
          {/* 📊 CONTEÚDO DA ABA DASHBOARD */}
          <TabPanel bg="gray.50" p={0}> 
            <Box p={6}>
              <Heading size="md" mb={6} color="gray.600">Visão Geral do Almoxarifado</Heading>
              
              {/* 1. CARDS DE KPI */}
              <SimpleGrid columns={[1, 2, 3, 5]} spacing={4} mb={8}>
                
                {/* 1. TOTAL GERAL */}
                 <StatCardModerno 
                  titulo="Total" 
                  valor={dadosDash.total} 
                  subtitulo="Solicitações"
                  icon={FaClipboardList} 
                  cor="gray" 
                />

                {/* 2. ATENDIDOS (TOTAL) - VERDE */}
                <StatCardModerno 
                  titulo="Atendidos Total" 
                  valor={dadosDash.atendidosTotal} 
                  subtitulo="Sem cortes"
                  icon={FaCheckCircle} 
                  cor="green" 
                />

                {/* 3. PARCIALMENTE - AZUL */}
                <StatCardModerno 
                  titulo="Parcial" 
                  valor={dadosDash.atendidosParcial} 
                  subtitulo="Com cortes"
                  icon={FaChartPie} 
                  cor="blue" 
                />

                {/* 4. RECUSADOS - VERMELHO */}
                <StatCardModerno 
                  titulo="Recusados" 
                  valor={dadosDash.recusados} 
                  subtitulo="Cancelados/Negados"
                  icon={FaTimesCircle} 
                  cor="red" 
                />

                {/* 5. PENDENTES - LARANJA */}
                <StatCardModerno 
                  titulo="Pendentes" 
                  valor={dadosDash.pendentes} 
                  subtitulo="Aguardando ação"
                  icon={FaExclamationTriangle} 
                  cor="orange" 
                />
              </SimpleGrid>

              {/* ================================================================== */}
              {/* 2. LINHA 1: STATUS GERAL (GRANDE E SOZINHO)                        */}
              {/* ================================================================== */}
              <Card bg="white" shadow="md" borderRadius="xl" mb={6}>
                <CardBody>
                  <Heading size="md" mb={6} color="gray.600" textAlign="center">
                    Status Geral das Solicitações
                  </Heading>
                  
                  {/* Aumentei a altura para 400px para ficar bem visível */}
                  <Box h={["300px", "400px"]} w="100%">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dadosGraficoStatus}
                          cx="50%"
                          cy="50%"
                          innerRadius={100} // Aumentado (era 60)
                          outerRadius={140} // Aumentado (era 80)
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {dadosGraficoStatus.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>

                  {/* Legenda Centralizada e maior */}
                  <SimpleGrid columns={[2, 4]} spacing={4} mt={6} maxW="800px" mx="auto">
                    <Box textAlign="center" borderRight="1px solid" borderColor="gray.100">
                      <Text fontSize="2xl" fontWeight="bold" color="green.500">
                        {dadosDash.percTotal.toFixed(0)}%
                      </Text>
                      <Text fontSize="sm" color="gray.500" fontWeight="bold">ATENDIDO (TOTAL)</Text>
                    </Box>

                    <Box textAlign="center" borderRight={["none", "1px solid"]} borderColor="gray.100">
                      <Text fontSize="2xl" fontWeight="bold" color="blue.500">
                        {dadosDash.percParcial.toFixed(0)}%
                      </Text>
                      <Text fontSize="sm" color="gray.500" fontWeight="bold">PARCIAL</Text>
                    </Box>

                    <Box textAlign="center" borderRight="1px solid" borderColor="gray.100">
                      <Text fontSize="2xl" fontWeight="bold" color="orange.500">
                        {dadosDash.percPendente.toFixed(0)}%
                      </Text>
                      <Text fontSize="sm" color="gray.500" fontWeight="bold">PENDENTE</Text>
                    </Box>

                    <Box textAlign="center">
                      <Text fontSize="2xl" fontWeight="bold" color="red.500">
                        {dadosDash.percRecusado.toFixed(0)}%
                      </Text>
                      <Text fontSize="sm" color="gray.500" fontWeight="bold">RECUSADO</Text>
                    </Box>
                  </SimpleGrid>
                </CardBody>
              </Card>

              {/* ================================================================== */}
              {/* 3. LINHA 2: TOP 10 PRODUTOS + ESTOQUE CRÍTICO (LADO A LADO)        */}
              {/* ================================================================== */}
              <Grid templateColumns={["1fr", "1fr", "1fr 1fr"]} gap={6} mb={6}>
                
                {/* ESQUERDA: GRÁFICO DE TOP 10 PRODUTOS */}
                <Card bg="white" shadow="md" borderRadius="xl" h="100%">
                  <CardBody>
                    <Heading size="sm" mb={6} color="gray.600">Top 10 Produtos Mais Pedidos</Heading>
                    {/* Aumentei a altura para 400px para alinhar melhor com a tabela ao lado */}
                    <Box h="400px" w="100%">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart layout="vertical" data={dadosTopProdutos} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                          <XAxis type="number" hide />
                          <YAxis dataKey="name" type="category" width={140} tick={{fontSize: 10}} />
                          <Tooltip cursor={{fill: 'transparent'}} />
                          <Bar dataKey="saida" fill="#805AD5" radius={[0, 4, 4, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </CardBody>
                </Card>

                {/* DIREITA: LISTA DE CRÍTICOS (QUE ESTAVA EMBAIXO) */}
                <Card bg="white" shadow="md" borderRadius="xl" h="100%">
                  <CardBody>
                    <Flex justify="space-between" mb={4}>
                       <Box>
                          <Heading size="sm" color="gray.600">Estoque Crítico</Heading>
                          <Text fontSize="xs" color="gray.400">Prioridade por Alto Consumo</Text>
                       </Box>
                       <Badge colorScheme="red" h="fit-content">Top 10</Badge>
                    </Flex>
                    
                    {/* Container com scroll caso a lista seja muito grande */}
                    <Box maxH="400px" overflowY="auto">
                      <Table variant="simple" size="sm">
                        <Thead position="sticky" top={0} bg="white" zIndex={1}>
                          <Tr>
                            <Th>Produto</Th>
                            <Th isNumeric>Saída</Th>
                            <Th isNumeric>Saldo</Th>
                          </Tr>
                        </Thead>
                        <Tbody>
                          {top10Criticos.map((prod) => (
                              <Tr key={prod.codigo}>
                                <Td fontSize="xs" fontWeight="medium" maxW="150px" isTruncated title={prod.descricao}>
                                  {prod.descricao}
                                </Td>
                                <Td isNumeric fontSize="xs" color="gray.500">
                                  {Number(prod.saida || 0)}
                                </Td>
                                <Td isNumeric>
                                  <Badge colorScheme="red" variant="solid" borderRadius="full" px={2}>
                                    {Number(prod.saldo).toFixed(0)}
                                  </Badge>
                                </Td>
                              </Tr>
                            ))
                          }
                          {top10Criticos.length === 0 && (
                             <Tr><Td colSpan={3} textAlign="center" color="green.500">Estoque saudável!</Td></Tr>
                          )}
                        </Tbody>
                      </Table>
                    </Box>
                  </CardBody>
                </Card>
              </Grid>

              {/* ================================================================== */}
              {/* 4. LINHA 3: TOP SETORES (SOLICITANTES) - SOBROU, FICA EMBAIXO      */}
              {/* ================================================================== */}
              <Card bg="white" shadow="md" borderRadius="xl" mb={6}>
                  <CardBody>
                    <Heading size="sm" mb={6} color="gray.600">Top 5 Setores Solicitantes</Heading>
                    <Box h="250px" w="100%">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart layout="vertical" data={dadosGraficoBarras} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                          <XAxis type="number" hide />
                          <YAxis dataKey="name" type="category" width={120} tick={{fontSize: 11}} />
                          <Tooltip cursor={{fill: 'transparent'}} />
                          <Bar dataKey="solicitacoes" fill="#0BC5EA" radius={[0, 4, 4, 0]} barSize={25} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </CardBody>
              </Card>

            </Box>
          </TabPanel>

          {/* 📋 CONTEÚDO ORIGINAL DA ABA PAINEL GESTOR (TAB 1) */}
          <TabPanel>
            
            
            {/* FILTRO COMPOSTO */}
            <FormControl mb={6}>
                <FormLabel htmlFor="filtroLocal" fontWeight="bold">Filtro</FormLabel>
                <Flex gap={4} wrap="wrap"> {/* wrap ajuda em telas menores */}
                    
                    {/* Filtro de Setores */}
                    <Select
                        id="filtroLocal"
                        placeholder="Todos os Setores"
                        value={filtroLocal}
                        onChange={(e) => setFiltroLocal(e.target.value)}
                        bg="white"
                        w="auto"        // Cresce conforme o conteúdo
                        minW="200px"    // Tamanho mínimo
                        fontWeight="bold"
                        cursor="pointer"
                    >
                        {locaisDisponiveis.map((local) => (
                            <option 
                                key={local} 
                                value={local === "TODOS OS SETORES" ? "" : local}
                            >
                                {local}
                            </option>
                        ))}
                    </Select>

                    {/* Filtro de Status */}
                    <Menu placement="bottom-start"> 
                        <MenuButton 
                            as={Button} 
                            bg="white" 
                            w="auto"        // Cresce conforme o texto selecionado
                            minW="200px"    // Tamanho mínimo
                            textAlign="left"
                            fontWeight="bold"
                            rightIcon={<Icon as={FaChevronDown} />}
                            // 🛠️ CORREÇÃO VISUAL: Força distribuição correta de espaço
                            display="flex"
                            justifyContent="space-between"
                            alignItems="center"
                        >
                            {/* Box limita o texto para não estourar a tela se for gigante */}
                            <Box as="span" flex="1" textAlign="left">
                                {filtroStatus || "Todos os Status"}
                            </Box>
                        </MenuButton>
                        <MenuList zIndex={20}>
                            <MenuItem 
                                onClick={() => setFiltroStatus("")}
                                bg={!filtroStatus ? "blue.100" : "white"}
                            >
                                Todos os Status
                            </MenuItem>
                            <MenuItem 
                                onClick={() => setFiltroStatus("PENDENTE")}
                                bg={filtroStatus === "PENDENTE" ? "blue.100" : "white"}
                            >
                                PENDENTE
                            </MenuItem>
                            <MenuItem 
                                onClick={() => setFiltroStatus("ATENDIDO")}
                                bg={filtroStatus === "ATENDIDO" ? "blue.100" : "white"}
                            >
                                ATENDIDO (Total)
                            </MenuItem>
                            <MenuItem 
                                onClick={() => setFiltroStatus("PARCIALMENTE ATENDIDO")}
                                bg={filtroStatus === "PARCIALMENTE ATENDIDO" ? "blue.100" : "white"}
                            >
                                PARCIALMENTE ATENDIDO
                            </MenuItem>
                            <MenuItem 
                                onClick={() => setFiltroStatus("RECUSADO")}
                                bg={filtroStatus === "RECUSADO" ? "blue.100" : "white"}
                            >
                                RECUSADO
                            </MenuItem>
                        </MenuList>
                    </Menu>
                </Flex>
            </FormControl>

            <Table variant="simple">
              <Thead>
                <Tr>
                  <Th>ID</Th>
                  <Th>Usuário</Th>
                  <Th>Local</Th>
                  <Th>Data Entrega</Th>
                  <Th>Status</Th>
                </Tr>
              </Thead>

              <Tbody>
                {solicitacoesFiltradas.map((s) => (
                  <Tr key={s.id}>
                    <Td>{s.id}</Td>
                    <Td>{s.usuario}</Td>
                    <Td>{s.local}</Td> 
                    <Td>{formatarData(s.data_entrega)}</Td>
                    <Td>
                      <Badge 
                        colorScheme={corStatus(s)}
                        cursor="pointer"
                        onClick={() => {
                          console.log("DADOS DA SOLICITAÇÃO:", s); 
                          console.log("👀 CAMPO OBSERVACAO:", s.observacao);

                          setSolicitacaoSelecionada(s);
                          setObsGestor(s.obs_gestor || ""); 
                          buscarItensSolicitacao(s.id);
                          onModalAprovarOpen();
                        }}
                      >
                        {s.status?.toUpperCase() === 'ATENDIDO' && s.teve_corte
                          ? "PARCIALMENTE ATENDIDO" 
                          : s.status}
                      </Badge>
                    </Td>
                    
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TabPanel>

          <TabPanel>
            <Heading size="md" mb={4}>
              Estoque Atual
            </Heading>

            <SimpleGrid columns={[1, 3]} spacing={6} mb={4}>
              <Card borderLeft="6px solid #2B6CB0">
                <CardBody>
                  <Flex align="center" gap={3}>
                    <Icon as={FaBoxOpen} boxSize={6} color="blue.600" />
                    <Stat>
                      <StatLabel>Produtos</StatLabel>
                      <StatNumber>{estoque.length}</StatNumber>
                    </Stat>
                  </Flex>
                </CardBody>
              </Card>

              <Card
                borderLeft="6px solid #E53E3E"
                cursor="pointer"
                onClick={() => {
                  setFiltroCriticoAtivo((prev) => !prev);
                  setPaginaAtual(1);
                }}
                bg={filtroCriticoAtivo ? "red.50" : "white"}
                transition="0.2s"
              >
                <CardBody>
                  <Flex align="center" gap={3}>
                    <Icon as={FaClipboardList} boxSize={6} color="red.500" />
                    <Stat>
                      <StatLabel>Baixo Estoque</StatLabel>
                      <StatNumber>
                        {estoque.filter((e) => e.saldo <= e.minimo).length}
                      </StatNumber>
                    </Stat>
                  </Flex>
                </CardBody>
              </Card>

              <Card borderLeft="6px solid #38A169">
                <CardBody>
                  <Flex align="center" gap={3}>
                    <Icon as={FaCheckCircle} boxSize={6} color="green.600" />
                    <Stat>
                      <StatLabel>Total Unidades</StatLabel>
                      <StatNumber>
                        {estoque
                          .reduce((acc, cur) => acc + Number(cur.saldo || 0), 0)
                          .toLocaleString("pt-BR", {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 2,
                          })}
                      </StatNumber>
                    </Stat>
                  </Flex>
                </CardBody>
              </Card>
            </SimpleGrid>
            <Flex justify="space-between" align="center" mb={4}>
    
    {/* 1. O Input de Pesquisa */}
    <Input
        placeholder="Pesquisar por descrição..."
        width="300px"
        value={filtroDescricao}
        onChange={(e) => {
            setFiltroDescricao(e.target.value);
            setPaginaAtual(1);
        }}
    />

    {/* 2. Os Botões (SEM NENHUMA CONDIÇÃO 'abaAtiva', ELES VÃO APARECER SEMPRE) */}
    <Flex gap={3}>
        <Button 
            leftIcon={<AddIcon />} 
            colorScheme="green" 
            onClick={onModalAdicionarOpen}
        >
            Adicionar
        </Button>
        
        <Button 
            colorScheme="blue" 
            onClick={handleAtualizarEstoque}
        >
            Atualizar Estoque
        </Button>
    </Flex>

</Flex>

            <Table variant="striped">
              <Thead>
                <Tr>
                  <Th>Código</Th>
                  <Th>Produto</Th>
                  <Th>Unidade</Th>
                  <Th>Saldo Atual</Th>
                  <Th>Saldo (UN)</Th>
                  <Th>Estoque Crítico</Th>
                  <Th>Mínimo</Th>
                </Tr>
              </Thead>

              <Tbody>
                {estoquePaginado.map((prod, index) => {
                  const entrada = Number(prod.entrada) || 0;
                  const saida = Number(prod.saida) || 0;
                  const converso = Number(prod.converso) || 1;

                  const saldoEmUnidadeMenor = entrada * converso - saida;
                  const saldoNaUnidadePrincipal =
                    saldoEmUnidadeMenor / converso;

                  // Se tivermos um valor 'manual' sendo digitado, usamos ele.
                  // Caso contrário, usamos o cálculo automático.
                  const valorExibido = prod.saldo_manual !== undefined 
                      ? prod.saldo_manual 
                      : saldoEmUnidadeMenor;

                  return (
                    <Tr key={prod.codigo}>
                      <Td>{prod.codigo}</Td>
                      <Td>{prod.descricao}</Td>
                      <Td>{prod.unidade}</Td>

                      <Td>
                        {saldoNaUnidadePrincipal.toLocaleString("pt-BR", {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 2,
                        })}{" "}
                        {prod.unidade}
                      </Td>

                      {/* 🆕 COLUNA SALDO (UN) EDITÁVEL */}
                      <Td>
                        <InputGroup size="sm">
                            <Input
                                type="number"
                                value={valorExibido}
                                onChange={(e) => handleSaldoChange(index, e.target.value)}
                                // Ao apertar ENTER, salva no backend
                                onKeyDown={async (e) => {
                                    if (e.key === "Enter") {
                                        try {
                                            // Você precisa ter essa rota no backend
                                            await axios.put(
                                                `${API}/api/almoxarifado/produtos/${prod.codigo}/ajuste-manual`, 
                                                { novo_saldo: Number(valorExibido) }
                                            );
                                            toast({
                                                title: "Saldo ajustado com sucesso!",
                                                status: "success",
                                                duration: 2000,
                                                isClosable: true,
                                            });
                                            // Recarrega para garantir que os dados estão alinhados
                                            handleAtualizarEstoque();
                                        } catch (err) {
                                            toast({
                                                title: "Erro ao ajustar saldo",
                                                description: "Verifique se a rota de ajuste existe no backend.",
                                                status: "error",
                                                duration: 3000,
                                                isClosable: true,
                                            });
                                        }
                                    }
                                }}
                                width="100px"
                                bg="white"
                                borderColor="gray.300"
                            />
                            {prod.segunda_unidade && (
                                <InputRightAddon children={prod.segunda_unidade} />
                            )}
                        </InputGroup>
                      </Td>

                      <Td>
                        <Input
                          size="sm"
                          type="number"
                          value={prod.minimo}
                          onChange={(e) =>
                            handleMinChange(index, e.target.value)
                          }
                          onKeyDown={async (e) => {
                            if (e.key === "Enter") {
                              try {
                                await axios.put(
                                  `${API}/api/almoxarifado/produtos/${prod.codigo}/minimo`,
                                  {
                                    minimo: Number(prod.minimo),
                                  }
                                );

                                const estoqueAtualizado = [...estoque];
                                estoqueAtualizado[inicio + index].minimo =
                                  Number(prod.minimo);
                                setEstoque(estoqueAtualizado);

                                toast({
                                  title: "Mínimo atualizado!",
                                  status: "success",
                                  duration: 2000,
                                  isClosable: true,
                                });
                              } catch (err) {
                                toast({
                                  title: "Erro ao salvar mínimo",
                                  status: "error",
                                  duration: 3000,
                                  isClosable: true,
                                });
                              }
                            }
                          }}
                          width="70px"
                        />
                      </Td>

                      <Td>
                        <Badge
                          colorScheme={
                            saldoEmUnidadeMenor <= prod.minimo ? "red" : "green"
                          }
                        >
                          {saldoEmUnidadeMenor <= prod.minimo
                            ? "CRÍTICO"
                            : "OK"}
                        </Badge>
                      </Td>
                    </Tr>
                  );
                })}
              </Tbody>
            </Table>
            <Flex justify="center" align="center" mt={4} gap={4}>
              <Button
                size="sm"
                onClick={() => setPaginaAtual((prev) => Math.max(prev - 1, 1))}
                isDisabled={paginaAtual === 1}
              >
                ← Anterior
              </Button>
              <Text fontWeight="bold">
                Página {paginaAtual} de {totalPaginas}
              </Text>
              <Button
                size="sm"
                onClick={() =>
                  setPaginaAtual((prev) => Math.min(prev + 1, totalPaginas))
                }
                isDisabled={paginaAtual === totalPaginas}
              >
                Próxima →
              </Button>
            </Flex>
          </TabPanel>

          <TabPanel>
              <Heading size="xl" mb={6} color="blue.600">⚙️ Configurações do Sistema</Heading>
              <CadastroUsuarioSetor 
                setores={todosOsSetoresDisponiveis} 
                API={API} 
                toast={toast} 
              />
          </TabPanel>
        </TabPanels>
      </Tabs>

      {/* Modal de carregamento com frases engraçadas */}
      <Modal
        isOpen={isOpen}
        onClose={() => {}}
        isCentered
        closeOnOverlayClick={false}
      >
        <ModalOverlay />
        <ModalContent bg="white" textAlign="center" p={8}>
          <ModalBody>
            <Spinner size="xl" color="blue.500" />
            <Text mt={6} fontWeight="bold">
              {fraseAtual}
            </Text>
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Modal de Aprovação de Solicitação (Detalhamento) */}
      <Modal
        isOpen={isModalAprovarOpen}
        onClose={onModalAprovarClose}
        isCentered
        size="3xl"
      >
        <ModalOverlay />
        <ModalContent>
          <ModalBody p={6}>
            <Heading size="md" mb={4}>
              Detalhes da Solicitação
            </Heading>
            {solicitacaoSelecionada &&
              (() => {
                const isEditable = solicitacaoSelecionada.status?.toUpperCase() === "PENDENTE";

                return (
                  <>
                    <Text>
                      <strong>ID:</strong> {solicitacaoSelecionada.id}
                    </Text>
                    <Text>
                      <strong>Usuário:</strong> {solicitacaoSelecionada.usuario}
                    </Text>
                    <Text>
                      <strong>Data de Entrega:</strong>{" "}
                      {formatarData(solicitacaoSelecionada.data_entrega)}
                    </Text>

                    {solicitacaoSelecionada.anexo_caminho && (
                      <Box mt={2}>
                        <Button 
                          size="sm" 
                          leftIcon={<ViewIcon />} 
                          colorScheme="teal" 
                          variant="solid" 
                          onClick={onAnexoOpen} 
                        >
                          Ver Anexo Enviado
                        </Button>
                      </Box>
                    )}

                    <Box 
                      mt={3} 
                      p={3} 
                      bg="gray.50" 
                      borderRadius="md" 
                      borderLeft="4px solid" 
                      borderColor="blue.500"
                    >
                        <Text fontWeight="bold" mb={1} color="blue.700">Observação do Usuário:</Text>
                        <Text fontSize="sm">
                          {
                            (solicitacaoSelecionada.observacao || "").trim() !== ""
                              ? solicitacaoSelecionada.observacao
                              : "*Nenhuma observação informada*"
                          }
                        </Text>
                    </Box>

<Box 
  mt={4} 
  p={3} 
  bg="gray.50" 
  borderRadius="md" 
  borderLeft="4px solid" 
  borderColor="green.500" 
>
  <Text fontWeight="bold" mb={1} color="green.700">Observação do Gestor:</Text>
  <Textarea
    placeholder="Adicione sua observação aqui..."
    value={obsGestor}
    onChange={(e) => setObsGestor(e.target.value)}
    isReadOnly={!isEditable} 
    minH={isEditable ? "80px" : "auto"} 
    bg={isEditable ? "white" : "transparent"} 
    border={isEditable ? "1px solid" : "none"} 
    borderColor={isEditable ? "gray.300" : "transparent"} 
    shadow={isEditable ? "sm" : "none"} 
    p={isEditable ? 2 : 0} 
    resize={isEditable ? "vertical" : "none"} 
    fontSize={isEditable ? "md" : "sm"}
  />
</Box>

                    <Box mt={4}>
                      <Text fontWeight="bold" mb={2}>
                        Itens da Solicitação:
                      </Text>
                        <Box 
                            borderRadius="lg" 
                            overflow="hidden" 
                            shadow="lg" 
                            border="1px solid" 
                            borderColor="gray.200"
                            width="100%" 
                        >
                          <Table size="sm" variant="simple">
                            <Thead>
                                <Tr bg="green.500"> 
                                  <Th color="white">Produto</Th>
                                  <Th color="white" isNumeric w="80px" verticalAlign="middle">Original</Th> 
                                  <Th color="white" textAlign="center" w="100px" verticalAlign="middle">Qtd</Th>
                                  <Th color="white" w="100px" verticalAlign="middle">Status</Th> 
                                  <Th color="white" w="60px" verticalAlign="middle">Ações</Th>
                              </Tr>
                            </Thead>
                           <Tbody>
    {itensSolicitacao.map((item, i) => {
        const isExcluded = item.quantidade === 0;
        const finalStatus = item.status_gestor || (isExcluded ? 'EXCLUIDO' : 'SOLICITADO');

        return ( 
            <Tr 
                key={i} 
                textDecoration={isExcluded ? 'line-through' : 'none'} 
                bg={isExcluded ? 'red.50' : 'white'}
            >
                <Td>{item.descricao_produto}</Td>
                
                <Td isNumeric fontWeight="bold" color="gray.600">
                    {item.quantidade_original || item.quantidade}
                </Td>

                <Td textAlign="center">
    <NumberInput
        size="sm"
        min={isExcluded ? 0 : 1} 
        value={item.quantidade}
        onChange={(valorString) => atualizarQuantidadeItem(i, valorString)}
        isReadOnly={!isEditable} 
        w="70px" 
    >
        <NumberInputField />
    </NumberInput>
</Td>
                <Td>
                    <Badge colorScheme={finalStatus === 'EXCLUIDO' ? 'red' : 'green'}>
                        {finalStatus}
                    </Badge>
                </Td>

                <Td>
                    {isEditable && ( 
                        <IconButton
                            size="sm"
                            colorScheme="red"
                            icon={<DeleteIcon />}
                            aria-label="Marcar como Excluído"
                            onClick={() => removerItemSolicitacao(i)} 
                        />
                    )}
                </Td>
            </Tr>
        ); 
    })}  
</Tbody>
                      </Table>
                        </Box>
                    </Box>

                    <Flex justify="flex-end" mt={6} gap={3}>
                      <Button onClick={onModalAprovarClose} variant="ghost">
                        Cancelar
                      </Button>
                      
                      {isEditable && (
                        <>
                          <Button colorScheme="red" onClick={() => handleConfirmarStatus("RECUSADO")}>
                            Negar Pedido
                          </Button>
                          <Button colorScheme="green" onClick={() => handleConfirmarStatus("ATENDIDO")}>
                            Confirmar Pedido
                          </Button>
                        </>
                      )}
                    </Flex>
                  </>
                );
              })()
            }
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Modal de Adicionar Entrada Manual */}
      <Modal
        isOpen={isModalAdicionarOpen}
        onClose={onModalAdicionarClose}
        isCentered
        size="xl"
      >
        <ModalOverlay />
        <ModalContent>
        <ModalHeader>Adicionar Saldo ao Estoque</ModalHeader>          <ModalCloseButton />
          <ModalBody pb={6}>
            <FormControl mb={4}>
              <FormLabel>Número</FormLabel>
              <Input
                placeholder="Número"
                value={numeroManual}
                onChange={(e) => setNumeroManual(e.target.value)}
              />
            </FormControl>

            <Flex gap={2} align="flex-end" mb={4}>
              <FormControl flex={2} position="relative">
                <FormLabel>Produto</FormLabel>
                <Input
                  placeholder="Buscar produto..."
                  value={produtoInput}
                  onChange={(e) => {
                    const valor = e.target.value.toUpperCase();
                    setProdutoInput(valor);
                    buscarProdutos(valor);
                  }}
                />
                {listaProdutos.length > 0 && (
                  <Box
                    position="absolute"
                    bg="white"
                    border="1px solid #ccc"
                    borderRadius="md"
                    maxH="150px"
                    overflowY="auto"
                    zIndex={10}
                    width="100%"
                    mt={1}
                  >
                    {listaProdutos.map((p) => (
                      <Box
                        key={p.codigo}
                        px={4}
                        py={2}
                        _hover={{ bg: "gray.100", cursor: "pointer" }}
                        onClick={() => {
                          setProdutoSelecionado(p);
                          setProdutoInput(`${p.descricao} (${p.codigo})`);
                          setListaProdutos([]);
                        }}
                      >
                        {p.descricao} ({p.codigo})
                      </Box>
                    ))}
                </Box>
                )}
              </FormControl>

              <FormControl flex={1}>
                <FormLabel>Quantidade</FormLabel>
                <NumberInput
                  min={1}
                  value={quantidadeAdicionar}
                  onChange={(v, n) => setQuantidadeAdicionar(n)}
                >
                  <NumberInputField />
                </NumberInput>
              </FormControl>

              <Button
                leftIcon={<AddIcon />}
                colorScheme="blue"
                mt={6}
                onClick={() => {
                  if (!produtoSelecionado || quantidadeAdicionar <= 0) return;

                  setItens((prev) => [
                    ...prev,
                    {
                      id: Date.now(),
                      produto: produtoSelecionado.descricao,
                      codigo: produtoSelecionado.codigo,
                      quantidade: quantidadeAdicionar,
                    },
                  ]);
                  setProdutoSelecionado(null);
                  setProdutoInput("");
                  setQuantidadeAdicionar(1);
                }}
              >
                Adicionar à lista
              </Button>
            </Flex>

            {itens.length > 0 && (
              <Table size="sm" variant="simple" mb={6}>
                <Thead>
                  <Tr>
                    <Th>Produto</Th>
                    <Th>Qtd</Th>
                    <Th>Ações</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {itens.map((item) => (
                    <Tr key={item.id}>
                      <Td>{item.produto}</Td>
                      <Td>{item.quantidade}</Td>
                      <Td>
                        <IconButton
                          size="sm"
                          colorScheme="red"
                          icon={<DeleteIcon />}
                          aria-label="Remover"
                          onClick={() =>
                            setItens(itens.filter((i) => i.id !== item.id))
                          }
                        />
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            )}

            <Flex justify="flex-end" gap={3}>
              <Button
                onClick={() => {
                  setNumeroManual("");
                  setProdutoInput("");
                  setProdutoSelecionado(null);
                  setQuantidadeAdicionar(1);
                  setItens([]);
                  onModalAdicionarClose(); 
                }}
              >
                Cancelar
              </Button>

              <Button colorScheme="green" onClick={handleLancarManual}>
                Lançar
              </Button>
            </Flex>
          </ModalBody>
        </ModalContent>
      </Modal>

      <Modal isOpen={isAnexoOpen} onClose={onAnexoClose} size="xl" isCentered>
        <ModalOverlay />
        <ModalContent h="85vh" maxW="90vw">
          <ModalHeader>Anexo da Solicitação</ModalHeader>
          <ModalCloseButton />
          <ModalBody display="flex" justifyContent="center" alignItems="center" bg="gray.100" p={2}>
            {solicitacaoSelecionada?.anexo_caminho ? (
              <>
                {solicitacaoSelecionada.anexo_caminho.toLowerCase().endsWith('.pdf') ? (
                  <iframe 
                    src={getUrlAnexo(solicitacaoSelecionada.anexo_caminho)} 
                    title="Anexo PDF" 
                    width="100%" 
                    height="100%" 
                    style={{ border: 'none', borderRadius: '8px' }} 
                  />
                ) : (
                  <Image 
                    src={getUrlAnexo(solicitacaoSelecionada.anexo_caminho)} 
                    alt="Comprovante" 
                    maxH="100%" 
                    objectFit="contain" 
                    borderRadius="md" 
                  />
                )}
              </>
            ) : ( <Text>Arquivo não encontrado.</Text> )}
          </ModalBody>
        </ModalContent>
      </Modal>

    </Box>
  );
};

export default GestorPage;
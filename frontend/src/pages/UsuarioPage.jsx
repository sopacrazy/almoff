import {
    Box,
    Heading,
    FormControl,
    FormLabel,
    Input,
    Textarea,
    Button,
    NumberInput,
    NumberInputField,
    useToast,
    Tabs,
    TabList,
    TabPanels,
    Tab,
    TabPanel,
    Table,
    Thead,
    Tbody,
    Tr,
    Th,
    Td,
    Badge,
    Flex,
    IconButton,
    VStack,
    // Imports dos Modais
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    useDisclosure,
    Text,
    Icon,
    Image, // 🆕 Importado para mostrar a foto
} from "@chakra-ui/react";
import axios from "axios";
import { AddIcon, DeleteIcon, ViewIcon } from "@chakra-ui/icons"; // 🆕 ViewIcon adicionado
import { useState, useEffect, useContext, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
// Ícone de Upload
import { FiUploadCloud } from 'react-icons/fi';

const UsuarioPage = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const { usuario: usuarioLogado } = useContext(AuthContext);

    const [produtos, setProdutos] = useState([]);
    const [produtoSelecionado, setProdutoSelecionado] = useState("");
    const [quantidade, setQuantidade] = useState(1);
    const [observacao, setObservacao] = useState("");
    const [itens, setItens] = useState([]);
    const [produtoIndex, setProdutoIndex] = useState(-1);
    const [usuario, setUsuario] = useState("");
    const [local, setLocal] = useState("");
    const [dataEntrega, setDataEntrega] = useState("");

    // Estados de Upload
    const [imagemProduto, setImagemProduto] = useState(null); 
    const [arquivoUpload, setArquivoUpload] = useState(null); 
    const [isDragging, setIsDragging] = useState(false);

    // Estados de Listagem
    const [minhasSolicitacoes, setMinhasSolicitacoes] = useState([]);
    const [abaAtiva, setAbaAtiva] = useState(0);
    const API_URL = import.meta.env.VITE_API_URL;

    // Modal de Detalhes
    const { 
        isOpen: isModalDetalhesOpen, 
        onOpen: onModalDetalhesOpen, 
        onClose: onModalDetalhesClose 
    } = useDisclosure();

    // 🆕 Modal de Anexo (Visualização)
    const { 
        isOpen: isAnexoOpen, 
        onOpen: onAnexoOpen, 
        onClose: onAnexoClose 
    } = useDisclosure();

    const [solicitacaoSelecionada, setSolicitacaoSelecionada] = useState(null);
    const [itensSolicitacao, setItensSolicitacao] = useState([]);

    const formatarData = (data) => {
        const d = new Date(data);
        return d.toLocaleDateString("pt-BR");
    };

    const corStatus = (solicitacao) => {
        const { status, teve_corte } = solicitacao;
        switch (status) {
            case "PENDENTE": return "yellow";
            case "APROVADO": return "blue";
            case "RECUSADO": return "red";
            case "ATENDIDO": return teve_corte ? "orange" : "green";
            default: return "gray";
        }
    };

    const statusTexto = (solicitacao) => {
        if (solicitacao.status === "ATENDIDO" && solicitacao.teve_corte) {
            return "PARCIALMENTE ATENDIDO";
        }
        return solicitacao.status;
    };

    // Helper para montar a URL da imagem no Backend
    const getUrlAnexo = (caminho) => {
        if (!caminho) return "";
        return `${API_URL}/api/almoxarifado/anexos/${caminho}`;
    };

    const buscarDetalhesSolicitacao = async (id) => {
        try {
            const res = await axios.get(
                `${API_URL}/api/almoxarifado/solicitacoes/${id}/itens`
            );
            setItensSolicitacao(res.data);
        } catch (err) {
            console.error("Erro ao buscar itens da solicitação:", err);
            setItensSolicitacao([]);
        }
    };

    const carregarSolicitacoes = useCallback(async () => {
        if (!usuarioLogado?.setor) return;

        try {
            const res = await axios.get(
                `${API_URL}/api/solicitacoes/${usuarioLogado.setor}`
            );
            setMinhasSolicitacoes(res.data);
        } catch (err) {
            console.error("Erro ao buscar solicitações:", err);
        }
    }, [API_URL, usuarioLogado?.setor]);

    useEffect(() => {
        if (usuarioLogado?.setor) {
            carregarSolicitacoes();
        }
    }, [usuarioLogado, carregarSolicitacoes]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            const fetchProdutos = async () => {
                try {
                    const response = await axios.get(
                        `${API_URL}/api/produtos?termo=${produtoSelecionado}`
                    );
                    setProdutos(response.data.slice(0, 10));
                } catch (error) {
                    console.error("Erro ao buscar produtos:", error);
                }
            };

            if (produtoSelecionado.length >= 2) {
                fetchProdutos();
            } else {
                setProdutos([]);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [produtoSelecionado, API_URL]);

    useEffect(() => {
        if (usuarioLogado) {
            setUsuario(usuarioLogado.setor?.toUpperCase() || "");
            setLocal(usuarioLogado.setor?.toUpperCase() || "PADRÃO");
        }
    }, [usuarioLogado]);

    useEffect(() => {
        if (isModalDetalhesOpen && solicitacaoSelecionada?.id) {
            buscarDetalhesSolicitacao(solicitacaoSelecionada.id);
        } else {
            setItensSolicitacao([]);
        }
    }, [isModalDetalhesOpen, solicitacaoSelecionada, API_URL]);

    const adicionarProduto = () => {
        if (!produtoSelecionado || quantidade <= 0) {
            toast({
                title: "Erro",
                description: "Preencha produto e quantidade corretamente.",
                status: "error",
                duration: 3000,
                isClosable: true,
            });
            return;
        }

        const codigoExtraido = produtoSelecionado.match(/\(([^)]+)\)/)?.[1];
        const produtoObj = produtos.find((p) => p.codigo === codigoExtraido);
        const nomeProduto = produtoObj ? produtoObj.descricao : produtoSelecionado;

        setItens((prev) => [
            ...prev,
            {
                id: Date.now(),
                produto: nomeProduto,
                codigo: codigoExtraido || nomeProduto,
                quantidade,
            },
        ]);
        setProdutoSelecionado("");
        setQuantidade(1);
    };

    const removerItem = (id) => {
        setItens((prev) => prev.filter((item) => item.id !== id));
    };

    // FUNÇÕES DE DRAG AND DROP
    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = (e) => { e.preventDefault(); setIsDragging(false); };
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            const isImage = file.type.startsWith('image/');
            const isPdf = file.type === 'application/pdf';

            if (isImage || isPdf) {
                setArquivoUpload(file);
            } else {
                toast({
                    title: "Arquivo Inválido",
                    description: "Por favor, solte apenas arquivos de imagem ou PDF.",
                    status: "error",
                    duration: 3000,
                    isClosable: true,
                });
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (itens.length === 0) {
            toast({ title: "Atenção", description: "Adicione pelo menos um produto.", status: "warning", duration: 3000, isClosable: true });
            return;
        }
        if (!dataEntrega) {
            toast({ title: "Atenção", description: "A Data de Entrega é obrigatória.", status: "warning", duration: 3000, isClosable: true });
            return;
        }
        if (observacao.trim() === "") {
            toast({ title: "Atenção", description: "A Observação é obrigatória.", status: "warning", duration: 3000, isClosable: true });
            return;
        }

        try {
            const formData = new FormData();
            formData.append("data_entrega", dataEntrega);
            formData.append("observacao", observacao);
            formData.append("usuario", usuarioLogado.setor);
            formData.append("local", usuarioLogado.setor);

            if (arquivoUpload) {
                formData.append("imagem_produto", arquivoUpload);
            }

            formData.append("itens", JSON.stringify(itens.map(item => ({
                codigo_produto: item.codigo,
                descricao_produto: item.produto,
                quantidade: item.quantidade,
            }))));

            const res = await axios.post(
                `${API_URL}/api/almoxarifado/solicitacoes`,
                formData
            );

            if (res.status === 201) {
                toast({ title: "Sucesso!", description: "Solicitação enviada com sucesso.", status: "success", duration: 5000, isClosable: true });
                
                setItens([]);
                setObservacao("");
                setDataEntrega("");
                setImagemProduto(null);
                setArquivoUpload(null);
                
                carregarSolicitacoes();
                setAbaAtiva(1);
            }
        } catch (error) {
            console.error("Erro ao enviar solicitação:", error);
            toast({ title: "Erro", description: "Não foi possível enviar a solicitação.", status: "error", duration: 5000, isClosable: true });
        }
    };

    const handleVerDetalhes = (solicitacao) => {
        setSolicitacaoSelecionada(solicitacao);
        buscarDetalhesSolicitacao(solicitacao.id);
        onModalDetalhesOpen();
    };

    return (
        <VStack spacing={0} align="stretch" maxW="5xl" mx="auto" mt={10}>
            <Tabs isFitted variant="unstyled" index={abaAtiva} onChange={setAbaAtiva}>
                <Box mb={-1} zIndex={1} px={0} pt={0} bg="transparent" borderBottom="2px solid" borderColor="gray.200" borderRadius="lg">
                    <TabList border="none" display="flex" justifyContent="flex-start" mb={0}>
                        <Tab fontSize="lg" fontWeight="semibold" color="white" bg={abaAtiva === 0 ? "green.500" : "gray.300"} _selected={{ color: "white", bg: "green.500", shadow: "lg" }} transition="all 0.2s ease-in-out" p={4} borderTopRadius="lg" w="180px" m={0} mr={2}>
                            Solicitar Produto
                        </Tab>
                        <Tab fontSize="lg" fontWeight="semibold" color="white" bg={abaAtiva === 1 ? "green.500" : "gray.300"} _selected={{ color: "white", bg: "green.500", shadow: "lg" }} transition="all 0.2s ease-in-out" p={4} borderTopRadius="lg" w="180px" m={0}>
                            Minhas Solicitações
                        </Tab>
                    </TabList>
                </Box>

                <Box p={6} borderWidth="1px" borderRadius="lg" bg="white" shadow="xl" mt={-1}>
                    <TabPanels>
                        <TabPanel p={0} pt={4}>
                            <Flex justify="space-between" align="center" mb={4}>
                                <Heading size="md">Nova Solicitação</Heading>
                            </Flex>

                            <Flex mb={6} gap={6} direction={["column", "row"]} align="flex-start" wrap="wrap">
                                {/* Upload */}
                                <Box width={["100%", "650px"]}>
                                    <FormControl>
                                        <FormLabel>Anexar Imagem (Opcional)</FormLabel>
                                        <Box p={9} borderWidth="1px" borderRadius="lg" borderColor={isDragging ? "blue.500" : "gray.200"} boxShadow={isDragging ? "lg" : "md"} bg={isDragging ? "blue.50" : "white"} textAlign="center" position="relative" cursor="pointer" _hover={{ borderColor: "blue.400" }} onClick={() => document.getElementById('image-upload-input').click()} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}>
                                            <VStack spacing={2} align="center">
                                                <Icon as={FiUploadCloud} w={16} h={16} color="gray.500" />
                                                <Text fontWeight="semibold" color="gray.700" textAlign="center">
                                                    {arquivoUpload ? <>Arquivo Selecionado: **{arquivoUpload.name}**</> : <>Arraste e Solte a Imagem Aqui<Text fontSize="sm" color="gray.500" mt={1}>ou clique para selecionar (Opcional)</Text></>}
                                                </Text>
                                                <Button colorScheme="blue" size="md" mt={3} onClick={(e) => { e.stopPropagation(); document.getElementById('image-upload-input').click(); }}>
                                                    {arquivoUpload ? "Trocar Arquivo" : "Selecionar Arquivo"}
                                                </Button>
                                            </VStack>
                                            <Input id="image-upload-input" type="file" accept="image/*, application/pdf" onChange={(e) => { const file = e.target.files[0]; if (file) setArquivoUpload(file); }} style={{ display: 'none' }} />
                                        </Box>
                                    </FormControl>
                                </Box>

                                {/* Data Entrega */}
                                <Box width={["100%", "200px"]}>
                                    <FormControl isRequired>
                                        <FormLabel>Data de Entrega</FormLabel>
                                        <Input type="date" value={dataEntrega} onChange={(e) => setDataEntrega(e.target.value)} size="lg" borderRadius="lg" boxShadow="md" borderColor="gray.300" borderWidth="1px" _focus={{ borderColor: "blue.500", boxShadow: "0 0 0 1px #4299e1" }} />
                                    </FormControl>
                                </Box>
                            </Flex>

                            <form onSubmit={handleSubmit}>
                                <Flex mb={4} gap={2} align="center" direction={["column", "row"]} position="relative">
                                    <Box flex="1" position="relative">
                                        <Input placeholder="Digite o nome ou código do produto" value={produtoSelecionado} onChange={(e) => { setProdutoSelecionado(e.target.value.toUpperCase()); setProdutoIndex(-1); }} onKeyDown={(e) => { /* Lógica de Teclado Mantida */ 
                                            if (produtos.length === 0) return;
                                            if (e.key === "ArrowDown") { e.preventDefault(); setProdutoIndex((prev) => (prev + 1) % produtos.length); }
                                            else if (e.key === "ArrowUp") { e.preventDefault(); setProdutoIndex((prev) => (prev - 1 + produtos.length) % produtos.length); }
                                            else if (e.key === "Enter" && produtoIndex >= 0) { e.preventDefault(); const prod = produtos[produtoIndex]; setProdutoSelecionado(`${prod.descricao.toUpperCase()} (${prod.codigo})`); setImagemProduto(prod.imagem_url || null); setProdutos([]); setProdutoIndex(-1); }
                                        }} />
                                        {produtoSelecionado && produtos.length > 0 && (
                                            <Box border="1px solid #ccc" borderRadius="md" mt={1} maxH="150px" overflowY="auto" bg="white" position="absolute" width="100%" zIndex="10">
                                                {produtos.map((prod, index) => (
                                                    <Box key={prod.codigo} px={4} py={2} bg={index === produtoIndex ? "gray.200" : "white"} _hover={{ bg: "gray.100", cursor: "pointer" }} onMouseEnter={() => setProdutoIndex(index)} onClick={() => { setProdutoSelecionado(`${prod.descricao.toUpperCase()} (${prod.codigo})`); setImagemProduto(prod.imagem_url || null); setProdutos([]); setProdutoIndex(-1); }}>
                                                        {prod.descricao} ({prod.codigo})
                                                    </Box>
                                                ))}
                                            </Box>
                                        )}
                                    </Box>
                                    <NumberInput min={1} value={quantidade} onChange={(value) => setQuantidade(Number(value))} width="100px"><NumberInputField /></NumberInput>
                                    <IconButton colorScheme="blue" aria-label="Adicionar Produto" icon={<AddIcon />} onClick={adicionarProduto} />
                                </Flex>

                                {itens.length > 0 && (
                                    <Box mb={4}>
                                        <Table size="sm" variant="simple">
                                            <Thead><Tr><Th>Produto</Th><Th>Qtd</Th><Th>Ações</Th></Tr></Thead>
                                            <Tbody>{itens.map((item) => (<Tr key={item.id}><Td>{item.produto}</Td><Td>{item.quantidade}</Td><Td><IconButton size="sm" colorScheme="red" icon={<DeleteIcon />} aria-label="Remover" onClick={() => removerItem(item.id)} /></Td></Tr>))}</Tbody>
                                        </Table>
                                    </Box>
                                )}

                                <FormControl mb={4} isRequired>
                                    <FormLabel>Observação</FormLabel>
                                    <Textarea placeholder="Ex: Preciso para reunião" value={observacao} onChange={(e) => setObservacao(e.target.value)} />
                                </FormControl>
                                <Button colorScheme="green" type="submit" width="100%">Enviar Solicitação</Button>
                            </form>
                        </TabPanel>

                        <TabPanel p={0} pt={4}>
                            <Heading mb={4} size="md">Minhas Solicitações</Heading>
                            <Table variant="striped">
                                <Thead><Tr><Th>ID</Th><Th>Data</Th><Th>Status</Th></Tr></Thead>
                                <Tbody>
                                    {minhasSolicitacoes.map((item) => (
                                        <Tr key={item.id}>
                                            <Td>{item.id}</Td>
                                            <Td>{new Date(item.criado_em).toLocaleDateString("pt-BR")}</Td>
                                            <Td><Badge colorScheme={corStatus(item)} cursor="pointer" onClick={() => handleVerDetalhes(item)}>{statusTexto(item)}</Badge></Td>
                                        </Tr>
                                    ))}
                                </Tbody>
                            </Table>
                        </TabPanel>
                    </TabPanels>
                </Box>
            </Tabs>

            {/* MODAL 1: DETALHES DA SOLICITAÇÃO */}
            <Modal isOpen={isModalDetalhesOpen} onClose={onModalDetalhesClose} isCentered size="3xl">
                <ModalOverlay />
                <ModalContent>
                    <ModalHeader>Detalhes da Solicitação #{solicitacaoSelecionada?.id}</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody p={6}>
                        {solicitacaoSelecionada && (
                            <VStack align="stretch" spacing={3}>
                                <Text><strong>Status Atual:</strong> <Badge colorScheme={corStatus(solicitacaoSelecionada)}>{statusTexto(solicitacaoSelecionada)}</Badge></Text>
                                
                                <Text><strong>Entrega Desejada:</strong> {formatarData(solicitacaoSelecionada.data_entrega)}</Text>

                                {/* 🟢 BOTÃO VER ANEXO AQUI - Só aparece se existir anexo */}
                                {solicitacaoSelecionada.anexo_caminho && (
                                    <Box>
                                        <Button 
                                            size="sm" 
                                            leftIcon={<ViewIcon />} 
                                            colorScheme="teal" 
                                            variant="solid" 
                                            onClick={onAnexoOpen} // Abre o modal de visualização
                                        >
                                            Ver Anexo Enviado
                                        </Button>
                                    </Box>
                                )}

                                {(solicitacaoSelecionada.observacao || "").trim() !== "" && <Text mt={2}><strong>Observação da Solicitação:</strong> <Text as="span" fontSize="md">{solicitacaoSelecionada.observacao}</Text></Text>}
                                <Text><strong>Observação Do Gestor:</strong> {solicitacaoSelecionada.obs_gestor ? solicitacaoSelecionada.obs_gestor : <Text as="span" color="gray.400" fontSize="sm">Nenhuma observação registrada.</Text>}</Text>

                                <Heading size="sm" mt={4}>Itens Solicitados:</Heading>
                                <Box borderRadius="lg" overflow="hidden" shadow="lg" mt={2} border="1px solid" borderColor="gray.200" width="100%">
                                    <Table size="sm" variant="simple">
                                        <Thead><Tr bg="green.500"><Th color="white">Produto</Th><Th color="white" isNumeric w="80px">Original</Th><Th color="white" isNumeric w="80px">Qtd Aprovada</Th></Tr></Thead>
                                        <Tbody>
                                            {itensSolicitacao.map((item, i) => (
                                                <Tr key={i}>
                                                    <Td>{item.descricao_produto} ({item.codigo_produto})</Td>
                                                    <Td isNumeric fontWeight="bold" color="gray.600">{item.quantidade_original}</Td>
                                                    <Td isNumeric><Text>{item.quantidade}</Text></Td>
                                                </Tr>
                                            ))}
                                        </Tbody>
                                    </Table>
                                </Box>
                            </VStack>
                        )}
                    </ModalBody>
                </ModalContent>
            </Modal>

            {/* 🆕 MODAL 2: VISUALIZAÇÃO DO ANEXO */}
            <Modal isOpen={isAnexoOpen} onClose={onAnexoClose} size="xl" isCentered>
                <ModalOverlay />
                <ModalContent h="85vh" maxW="90vw"> {/* Tamanho maior para facilitar leitura */}
                    <ModalHeader>Visualizando Anexo</ModalHeader>
                    <ModalCloseButton />
                    <ModalBody display="flex" justifyContent="center" alignItems="center" bg="gray.100" p={2}>
                        {solicitacaoSelecionada?.anexo_caminho ? (
                            <>
                                {/* Se for PDF, usa iframe */}
                                {solicitacaoSelecionada.anexo_caminho.toLowerCase().endsWith('.pdf') ? (
                                    <iframe 
                                        src={getUrlAnexo(solicitacaoSelecionada.anexo_caminho)} 
                                        title="Anexo PDF"
                                        width="100%" 
                                        height="100%" 
                                        style={{ border: 'none', borderRadius: '8px' }}
                                    />
                                ) : (
                                    /* Se for Imagem, usa Image do Chakra */
                                    <Image 
                                        src={getUrlAnexo(solicitacaoSelecionada.anexo_caminho)} 
                                        alt="Comprovante" 
                                        maxH="100%" 
                                        objectFit="contain" 
                                        borderRadius="md"
                                    />
                                )}
                            </>
                        ) : (
                            <Text>Arquivo não encontrado.</Text>
                        )}
                    </ModalBody>
                </ModalContent>
            </Modal>

        </VStack>
    );
};

export default UsuarioPage;
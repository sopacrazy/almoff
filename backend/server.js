const express = require("express");
const cors = require("cors");
const { sql, getPool } = require("../backend/mssql");
const { createPool } = require("mysql2/promise");
require("dotenv").config();
// 💡 IMPORTAR BIBLIOTECAS NECESSÁRIAS
const multer = require("multer");
const path = require("path");
const fs = require("fs"); 


// ==========================================================
// 💡 FUNÇÃO AUXILIAR PARA CORRIGIR O FORMATO DA DATA
// ==========================================================
const formatarDataParaSQL = (dataString) => {
    if (!dataString) return null;
    const partes = dataString.split("/");
    if (partes.length === 3) {
        const [dia, mes, ano] = partes;
        return `${ano}-${mes}-${dia}`;
    }
    return dataString;
};

const dbConfig = {
    user: process.env.MSSQL_USER,
    password: process.env.MSSQL_PASSWORD,
    server: process.env.MSSQL_SERVER,
    database: process.env.MSSQL_DATABASE,
    options: {
        encrypt: process.env.MSSQL_ENCRYPT === "true",
        trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERT === "true",
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 60000,
    },
    connectionTimeout: 30000,
    requestTimeout: 60000,
};

let dbMySQL;

async function criarPoolMySQL() {
    try {
        dbMySQL = await createPool({
            host: process.env.OCORR_HOST,
            user: process.env.OCORR_USER,
            password: process.env.OCORR_PASSWORD,
            database: process.env.OCORR_DATABASE,
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0,
            connectTimeout: 10000,
        });

        console.log("✅ Conectado ao MySQL (ocorrências)");

        setInterval(async () => {
            try {
                const conn = await dbMySQL.getConnection();
                await conn.ping();
                conn.release();
            } catch (err) {
                console.error("⚠️ Ping MySQL falhou, tentando recriar pool...");
                await criarPoolMySQL();
            }
        }, 30000);
    } catch (err) {
        console.error("❌ Erro ao criar pool MySQL:", err);
        setTimeout(criarPoolMySQL, 5000);
    }
}

criarPoolMySQL();

process.on("unhandledRejection", (err) => {
    console.error("🔴 Erro não tratado:", err);
});

async function getSqlConnection() {
    try {
        const pool = await sql.connect(dbConfig);
        return pool;
    } catch (err) {
        console.error("❌ Erro ao conectar ao SQL Server:", err);
        throw err;
    }
}

module.exports = {
    getSqlConnection,
    getMySQL: () => dbMySQL,
};

const app = express();

app.use(cors());
app.use(express.json());

// ----------------------------------------------------------------------
// 🚨 CONFIGURAÇÃO DO MULTER PARA UPLOAD DE ARQUIVOS
// ----------------------------------------------------------------------

// 1. Definição do caminho de destino
const UPLOAD_PATH = "\\\\192.168.10.49\\Adriano\\almo_img";

// 2. Configuração do storage para renomear e definir destino
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // 💡 MELHORIA: Tenta criar o diretório recursivamente se ele não existir.
        // Isso ajuda a evitar falhas de "ENOENT" (No such file or directory).
        try {
            if (!fs.existsSync(UPLOAD_PATH)) {
                // O Multer executa em um contexto Node.js que precisa ter permissão
                // de escrita na pasta de rede para que 'fs.mkdirSync' e 'cb(null, UPLOAD_PATH)' funcionem.
                fs.mkdirSync(UPLOAD_PATH, { recursive: true });
            }
            cb(null, UPLOAD_PATH);
        } catch (error) {
            console.error("❌ Erro de Sistema ao salvar arquivo no caminho de rede:", UPLOAD_PATH);
            console.error("   Detalhes do Erro (Código):", error.code);
            console.error("   Detalhes do Erro (Mensagem):", error.message);
            // Passa o erro para o Multer/Express lidar
            cb(new Error("Falha ao configurar o caminho de destino do upload. Verifique as permissões de rede."), false);
        }
    },
    filename: (req, file, cb) => {
        const timestamp = Date.now();
        // Preserva o nome original do arquivo, garantindo o encoding UTF8
        const originalname = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const filename = `${timestamp}-${originalname}`;
        cb(null, filename);
    }
});

// 3. Configuração do filtro para aceitar apenas JPEG, PNG e PDF
const fileFilter = (req, file, cb) => {
    const mimeType = file.mimetype;
    if (mimeType === 'image/jpeg' || mimeType === 'image/png' || mimeType === 'application/pdf') {
        cb(null, true);
    } else {
        cb(new Error("Tipo de arquivo não suportado. Use JPEG, PNG ou PDF."), false);
    }
};

// 4. Criação da instância do Multer
const upload = multer({ 
    storage: storage, 
    fileFilter: fileFilter,
    limits: { 
        fileSize: 5 * 1024 * 1024 // Limite de 5MB (opcional)
    }
});

// 🔴 IMPORTANTE: Mantive comentado para garantir que usamos as rotas abaixo
// app.use("/api/almoxarifado", require("./routes/almoxarifado"));
app.use("/api/produtos", require("./routes/produtos"));


// -----------------------------------------------------------------
// 🆕 ROTA DE LOGIN
// -----------------------------------------------------------------
app.post("/api/auth/login", async (req, res) => {
    const { username, password } = req.body;
    console.log("Recebendo dados de login:", req.body);

    if (!username || !password) {
        return res.status(400).json({ erro: "Login e senha são obrigatórios." });
    }

    const conn = await dbMySQL.getConnection();
    try {
        const loginUpper = username.toUpperCase();
        const [users] = await conn.query(
            "SELECT id, login, senha, papel FROM almo_setor_usuarios WHERE login = ?",
            [loginUpper]
        );

        if (users.length === 0) {
            conn.release();
            return res.status(401).json({ erro: "Credenciais inválidas" });
        }

        const user = users[0];
        const passwordMatch = (password === user.senha);

        if (!passwordMatch) {
            conn.release();
            return res.status(401).json({ erro: "Credenciais inválidas" });
        }

        res.json({
            sucesso: true,
            user: {
                id: user.id,
                setor: user.login,
                papel: user.papel
            }
        });

    } catch (err) {
        console.error("Erro no processamento do login:", err);
        res.status(500).json({ erro: "Erro interno do servidor." });
    } finally {
        conn.release();
    }
});

// -----------------------------------------------------------------
// 🆕 ROTA PARA CADASTRO DE USUÁRIO/SETOR
// -----------------------------------------------------------------
app.post("/api/auth/register-sector", async (req, res) => {
    const { setor, senha, papel } = req.body;

    if (!setor || !senha) {
        return res.status(400).json({ erro: "Setor e senha são obrigatórios." });
    }

    if (senha.length < 6) {
        return res.status(400).json({ erro: "A senha deve ter pelo menos 6 caracteres." });
    }

    const conn = await dbMySQL.getConnection();
    try {
        const setorUpper = setor.toUpperCase();
        const papelFinal = papel?.toUpperCase() || 'USUARIO';

        const [existing] = await conn.query(
            "SELECT id FROM almo_setor_usuarios WHERE login = ?",
            [setorUpper]
        );

        if (existing.length > 0) {
            conn.release();
            return res.status(409).json({ erro: `O Setor "${setor}" já está cadastrado.` });
        }

        await conn.query(
            `INSERT INTO almo_setor_usuarios (login, senha, papel) VALUES (?, ?, ?)`,
            [setorUpper, senha, papelFinal]
        );

        res.json({ sucesso: true, mensagem: `Setor ${setor} cadastrado com papel: ${papelFinal}.` });

    } catch (err) {
        console.error("Erro ao cadastrar setor:", err);
        res.status(500).json({ erro: "Erro interno ao cadastrar o setor." });
    } finally {
        conn.release();
    }
});

/// 🔁 Importar entradas do Protheus (COM TRAVA DE SEGURANÇA EM JS)
app.get("/api/importar-entradas", async (req, res) => {
    console.log("🔥 ROTA '/api/importar-entradas' FOI ACIONADA!");

    try {
        console.log("🔌 Tentando conectar ao SQL Server (Protheus)...");
        const pool = await getSqlConnection();
        
        // =================================================================
        // 📅 DEFINA A DATA DE CORTE AQUI (Formato texto 'AAAAMMDD')
        // =================================================================
        const dataCorte = '20251203'; 
        console.log(`📅 FILTRANDO NOTAS A PARTIR DE: ${dataCorte} (No SQL e no JS)`);

        // 1. Busca Produtos (SB1)
        const resultProdutos = await pool.request().query(`
            SELECT B1_COD AS codigo, B1_DESC AS descricao, B1_TIPO AS tipo, B1_UM AS unidade, 
            B1_GRUPO AS grupo, B1_SEGUM AS segunda_unidade, B1_CONV AS converso
            FROM SB1140
            WHERE D_E_L_E_T_ = '' AND B1_FILIAL = '' AND B1_MSBLQL IN ('', '2') AND B1_COD LIKE 'MC%'
        `);
        
        const produtos = resultProdutos.recordset;
        const conn = await dbMySQL.getConnection();
        let totalImportado = 0;

        for (const item of produtos) {
            const [existe] = await conn.query("SELECT 1 FROM almo_produtos WHERE codigo = ? LIMIT 1", [item.codigo]);
            if (existe.length === 0) {
                const valorConverso = parseFloat(item.converso) > 0 ? parseFloat(item.converso) : 1;
                await conn.query(
                    `INSERT INTO almo_produtos (codigo, descricao, tipo, unidade, grupo, segunda_unidade, converso, entrada, saida) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)`,
                    [item.codigo, item.descricao, item.tipo, item.unidade, item.grupo, item.segunda_unidade, valorConverso]
                );
                totalImportado++;
            }
        }

        // 2. Busca Notas/Saldos (SD1)
        console.log("🔍 Buscando notas já importadas para não duplicar...");
        const [notasImportadas] = await conn.query("SELECT numero_nota FROM almo_saldos_importados");
        const notasIgnorar = notasImportadas.map((n) => n.numero_nota);

        let resultSaldos;

        // Query com filtro de data no SQL
        if (notasIgnorar.length === 0) {
            resultSaldos = await pool.request().query(`
                SELECT D1_DOC AS nota, D1_COD AS codigo, D1_QUANT AS quantidade, D1_EMISSAO AS emissao
                FROM SD1140 
                WHERE D_E_L_E_T_ = '' 
                  AND D1_FILIAL = '01' 
                  AND D1_COD LIKE 'MC%'
                  AND D1_EMISSAO >= '${dataCorte}' 
            `);
        } else {
            const notasParaIn = notasIgnorar.map((nota) => `'${nota}'`).join(",");
            resultSaldos = await pool.request().query(`
                SELECT D1_DOC AS nota, D1_COD AS codigo, D1_QUANT AS quantidade, D1_EMISSAO AS emissao
                FROM SD1140 
                WHERE D_E_L_E_T_ = '' 
                  AND D1_FILIAL = '01' 
                  AND D1_COD LIKE 'MC%' 
                  AND D1_EMISSAO >= '${dataCorte}'
                  AND D1_DOC NOT IN (${notasParaIn})
            `);
        }

        const saldos = resultSaldos.recordset;
        let ignoradosPorData = 0;
        let processados = 0;

        // 🆕 Mudança aqui: Usamos MAP para guardar Nota -> Data de Emissão
        const notasParaSalvar = new Map();

        // 🛡️ LOOP COM TRAVA DE SEGURANÇA JAVASCRIPT
        for (const item of saldos) {
            
            // Verifica se a data é válida e aplica a trava
            const emissaoItem = String(item.emissao).trim(); 

            if (emissaoItem < dataCorte) {
                console.warn(`⛔ BLOQUEADO PELO JS: Nota ${item.nota} com data ${emissaoItem} (Anterior a ${dataCorte})`);
                ignoradosPorData++;
                continue; // PULA este item
            }

            // Se passou na trava, atualiza o banco
            await conn.query(
                `UPDATE almo_produtos SET entrada = entrada + ?, saldo = saldo + ? WHERE codigo = ?`,
                [item.quantidade, item.quantidade, item.codigo]
            );
            
            // Guarda a nota e a data de emissão no Map
            notasParaSalvar.set(item.nota, emissaoItem);
            processados++;
        }

        // Salva as notas e a data de emissão na tabela de histórico
        for (const [nota, dataEmissao] of notasParaSalvar) {
            // Formata de '20251205' para '2025-12-05' para o MySQL aceitar como DATE
            const dataFormatada = `${dataEmissao.substring(0, 4)}-${dataEmissao.substring(4, 6)}-${dataEmissao.substring(6, 8)}`;

            await conn.query(
                `INSERT INTO almo_saldos_importados (numero_nota, data_emissao, importado_em) VALUES (?, ?, NOW())`, 
                [nota, dataFormatada]
            );
        }

        conn.release();

        console.log(`✅ FIM DA IMPORTAÇÃO.`);
        console.log(`   - Encontrados no SQL: ${saldos.length}`);
        console.log(`   - Bloqueados pelo JS (Data antiga): ${ignoradosPorData}`);
        console.log(`   - Processados com sucesso: ${processados}`);

        res.json({ 
            sucesso: true, 
            totalProdutosNovos: totalImportado, 
            totalNotasProcessadas: notasParaSalvar.size, 
            totalEntradas: processados,
            ignoradosData: ignoradosPorData
        });

    } catch (err) {
        console.error("❌ ERRO FATAL NA IMPORTAÇÃO:", err);
        res.status(500).send("Erro ao importar dados");
    }
});
// ----------------------------------------------------------------------
// 🟢 ROTA DE PRODUTOS ESPECÍFICA DO ALMOXARIFADO (Limpa)
// ----------------------------------------------------------------------
app.get("/api/almoxarifado/produtos", async (req, res) => {
    try {
        const conn = await dbMySQL.getConnection();
        
        // Armazena a query multi-linha
        const sqlQuery = `
            SELECT id, codigo, descricao, tipo, unidade, grupo, segunda_unidade, entrada, saida, (entrada - saida) AS saldo, minimo, estoque_critico, converso, imagem_url 
            FROM almo_produtos
            ORDER BY descricao ASC
        `;
        
        // 🚨 APLICAÇÃO CRÍTICA: .trim() para limpar espaços e quebras de linha antes de enviar ao MySQL
        const [produtos] = await conn.query(sqlQuery.trim()); 
        
        conn.release();
        res.json(produtos);
    } catch (err) {
        console.error("Erro ao buscar produtos do almoxarifado:", err);
        res.status(500).json({ erro: "Erro ao buscar produtos" });
    }
});

// E na rota /api/produtos (use o mesmo princípio, ou uma linha única)
app.get("/api/produtos", async (req, res) => {
    try {
        const conn = await dbMySQL.getConnection();
        const sqlQuery = `SELECT id, codigo, descricao, tipo, unidade, grupo, segunda_unidade, entrada, saida, (entrada - saida) AS saldo, minimo, estoque_critico, converso, imagem_url FROM almo_produtos ORDER BY descricao ASC`;
        
        // 🚨 Aplique o .trim() ou coloque em uma linha única (como neste exemplo para /api/produtos)
        const [produtos] = await conn.query(sqlQuery.trim());
        
        conn.release();
        res.json(produtos);
    } catch (err) {
        console.error("Erro ao buscar produtos:", err);
        res.status(500).json({ erro: "Erro ao buscar produtos" });
    }
});

app.put("/api/produtos/:codigo/estoque-critico", async (req, res) => {
    const { codigo } = req.params;
    const { estoque_critico } = req.body;
    try {
        const conn = await dbMySQL.getConnection();
        await conn.query(`UPDATE almo_produtos SET estoque_critico = ? WHERE codigo = ?`, [estoque_critico, codigo]);
        conn.release();
        res.json({ sucesso: true });
    } catch (err) {
        res.status(500).json({ erro: "Erro ao atualizar estoque crítico" });
    }
});

app.put("/api/almoxarifado/produtos/:codigo/minimo", async (req, res) => {
    const { codigo } = req.params;
    const { minimo } = req.body;
    try {
        const conn = await dbMySQL.getConnection();
        // A lógica do SQL está correta, apenas o endpoint HTTP estava errado.
        await conn.query(`UPDATE almo_produtos SET minimo = ? WHERE codigo = ?`, [minimo, codigo]);
        conn.release();
        res.json({ sucesso: true });
    } catch (err) {
        console.error("Erro ao atualizar mínimo:", err); // Boa prática: logar o erro
        res.status(500).json({ erro: "Erro ao atualizar mínimo" });
    }
});

// ----------------------------------------------------------------------
// 🟢 ROTA DE SOLICITAÇÃO (CRIAÇÃO)
// ----------------------------------------------------------------------
// 🚨 CORREÇÃO 1: Adiciona Multer com tratamento de erro como middleware
app.post("/api/almoxarifado/solicitacoes", (req, res, next) => {
    // Middleware do Multer (salva com nome temporário primeiro)
    upload.single("imagem_produto")(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            console.error("Erro Multer:", err.message);
            return res.status(500).json({ erro: `Falha no upload: ${err.message}` });
        } else if (err) {
            console.error("Erro Desconhecido:", err.message);
            return res.status(500).json({ erro: `Erro no upload: ${err.message}` });
        }
        next();
    });
}, async (req, res) => {
    
    const { usuario, local, data_entrega, observacao, itens } = req.body;
    const arquivoTemporario = req.file; // O arquivo com nome "timestamp"
    
    // Parse dos itens
    let itensParsed;
    try {
        itensParsed = JSON.parse(itens);
    } catch (e) {
        if (arquivoTemporario) fs.unlinkSync(arquivoTemporario.path); // Apaga se der erro
        return res.status(400).json({ erro: "Formato de itens inválido." });
    }

    if (!usuario || !local || !data_entrega || !Array.isArray(itensParsed) || itensParsed.length === 0) {
        if (arquivoTemporario) fs.unlinkSync(arquivoTemporario.path);
        return res.status(400).json({ erro: "Dados incompletos ou inválidos" });
    }
    
    const dataEntregaFormatada = formatarDataParaSQL(data_entrega);
    const conn = await dbMySQL.getConnection();

    try {
        await conn.beginTransaction();
        
        // 1. Insere a solicitação (ainda sem o caminho final do anexo)
        //    Passamos NULL ou uma string vazia no anexo_caminho por enquanto.
        const [result] = await conn.query(
            `INSERT INTO almo_solicitacoes (usuario, local, data_entrega, observacao, status, criado_em, anexo_caminho) VALUES (?, ?, ?, ?, 'PENDENTE', NOW(), NULL)`,
            [usuario, local, dataEntregaFormatada, observacao]
        );
        
        const solicitacaoId = result.insertId; // 💡 AQUI TEMOS O ID (Ex: 93)
        let nomeFinalArquivo = null;

        // 2. Se houver arquivo, renomeamos ele agora usando o ID
        if (arquivoTemporario) {
            const extensao = path.extname(arquivoTemporario.originalname); // Pega .png, .jpg ou .pdf
            nomeFinalArquivo = `${solicitacaoId}${extensao}`; // Ex: "93.png"
            
            const caminhoAntigo = arquivoTemporario.path;
            const caminhoNovo = path.join(path.dirname(caminhoAntigo), nomeFinalArquivo);

            // Renomeia o arquivo físico na pasta
            fs.renameSync(caminhoAntigo, caminhoNovo);

            // Atualiza o registro no banco com o nome correto
            await conn.query(
                `UPDATE almo_solicitacoes SET anexo_caminho = ? WHERE id = ?`,
                [nomeFinalArquivo, solicitacaoId]
            );
        }
        
        // 3. Insere os itens
        for (const item of itensParsed) {
            const produtoDescricao = item.descricao_produto || 'Produto sem descrição';
            await conn.query(
                `INSERT INTO almo_solicitacoes_itens (solicitacao_id, codigo_produto, descricao_produto, quantidade, quantidade_original, status_gestor) VALUES (?, ?, ?, ?, ?, ?)`,
                [
                  solicitacaoId, 
                  item.codigo_produto, 
                  produtoDescricao,
                  item.quantidade, 
                  item.quantidade, 
                  'SOLICITADO'     
                ]
            );
        }
        
        await conn.commit();
        
        console.log(`✅ Solicitação #${solicitacaoId} criada com sucesso. Arquivo: ${nomeFinalArquivo || 'Nenhum'}`);
        res.status(201).json({ sucesso: true, id: solicitacaoId, anexo: nomeFinalArquivo });
        
    } catch (err) {
        await conn.rollback();
        console.error("Erro ao salvar solicitação:", err);
        
        // Se der erro no SQL, apaga o arquivo temporário (se ainda existir)
        if (arquivoTemporario && fs.existsSync(arquivoTemporario.path)) {
            try { fs.unlinkSync(arquivoTemporario.path); } catch(e) {}
        }
        
        res.status(500).json({ erro: "Erro interno ao salvar solicitação" });
    } finally {
        conn.release();
    }
});

app.put("/api/produtos/:codigo/estoque-critico", async (req, res) => {
    const { codigo } = req.params;
    const { estoque_critico } = req.body;
    try {
        const conn = await dbMySQL.getConnection();
        await conn.query(`UPDATE almo_produtos SET estoque_critico = ? WHERE codigo = ?`, [estoque_critico, codigo]);
        conn.release();
        res.json({ sucesso: true });
    } catch (err) {
        res.status(500).json({ erro: "Erro ao atualizar estoque crítico" });
    }
});

// ----------------------------------------------------------------------
// 🟢 ROTA DE SOLICITAÇÃO POR USUÁRIO (Corrigida e Limpa)
// ----------------------------------------------------------------------
app.get("/api/solicitacoes/:usuario", async (req, res) => {
    const { usuario } = req.params;
    try {
        const conn = await dbMySQL.getConnection();
        
        // Query principal da solicitação (limpa)
        const [solicitacoes] = await conn.query(
            `SELECT id, usuario, local, data_entrega, observacao, obs_gestor, status, criado_em, anexo_caminho FROM almo_solicitacoes WHERE usuario = ? ORDER BY criado_em DESC`,
            [usuario.toUpperCase()]
        );

        // Lógica de verificação de corte para cada solicitação
        for (const solicitacao of solicitacoes) {
            // Busca os itens desta solicitação (limpa)
            const [itens] = await conn.query(
                `SELECT quantidade, quantidade_original FROM almo_solicitacoes_itens WHERE solicitacao_id = ?`,
                [solicitacao.id]
            );
            
            let totalOriginal = 0;
            let totalFinal = 0;

            for (const item of itens) {
                // Usa o valor do banco de dados, tratando itens antigos ou nulos
                const original = item.quantidade_original || item.quantidade;
                
                totalOriginal += original;
                totalFinal += item.quantidade;
            }
            
            // Cria a flag: Se a soma final for menor que a original, houve corte.
            solicitacao.teve_corte = totalFinal < totalOriginal;
        }
        
        conn.release();
        res.json(solicitacoes);
    } catch (err) {
        console.error("Erro ao buscar solicitações do usuário:", err);
        res.status(500).json({ erro: "Erro ao buscar solicitações" });
    }
});
// ----------------------------------------------------------------------
// 🟢 ROTA DE BUSCA DE SOLICITAÇÕES (GESTOR) (Corrigida e Limpa)
// ----------------------------------------------------------------------
app.get("/api/almoxarifado/solicitacoes", async (req, res) => {
    const { local } = req.query; 
    try {
        const conn = await dbMySQL.getConnection();

        let query = `SELECT id, usuario, local, data_entrega, observacao, obs_gestor, status, criado_em, anexo_caminho FROM almo_solicitacoes`; // Query limpa principal

        let params = [];
        
        if (local) {
            query += ` WHERE TRIM(local) = ?`;
            params.push(local.toUpperCase()); 
        }

        query += ` ORDER BY criado_em DESC`;
        
        console.log("🔥 BUSCANDO SOLICITAÇÕES (GESTOR) - SQL:", query);

        const [solicitacoes] = await conn.query(query.trim(), params);
        // Lógica de verificação de corte para cada solicitação
        for (const solicitacao of solicitacoes) {
            // Busca os itens desta solicitação (limpa)
            const [itens] = await conn.query(
                `SELECT quantidade, quantidade_original FROM almo_solicitacoes_itens WHERE solicitacao_id = ?`,
                [solicitacao.id]
            );

            let totalOriginal = 0;
            let totalFinal = 0;

            for (const item of itens) {
                // Trata itens antigos (sem quantidade_original)
                const original = item.quantidade_original || item.quantidade;
                
                totalOriginal += original;
                totalFinal += item.quantidade;
            }
            
            // Cria a flag: Se a soma final for menor que a original, houve corte.
            solicitacao.teve_corte = totalFinal < totalOriginal;
        }
        
        conn.release();
        
        res.json(solicitacoes);

    } catch (error) {
        console.error("Erro ao buscar solicitações (Gestor):", error);
        res.status(500).json({ erro: "Erro ao buscar solicitações" });
    }
});

// ----------------------------------------------------------------------
// 🟢 ROTAS DE ITENS (CORRIGIDAS COM PREFIXO CORRETO)
// ----------------------------------------------------------------------

// 1. Rota GET para BUSCAR itens (ESTAVA FALTANDO!)
app.get("/api/almoxarifado/solicitacoes/:id/itens", async (req, res) => {
    const { id } = req.params;
    try {
        const conn = await dbMySQL.getConnection();
        const [itens] = await conn.query(
            `SELECT codigo_produto, descricao_produto, quantidade, quantidade_original, status_gestor FROM almo_solicitacoes_itens WHERE solicitacao_id = ?`,
            [id]
        );
        conn.release();
        res.json(itens);
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: "Erro ao buscar itens da solicitação" });
    }
});

// 2. Rota PUT para ATUALIZAR quantidade
app.put("/api/almoxarifado/solicitacoes/:id/itens", async (req, res) => {
    const { id } = req.params;
    const { itens } = req.body;
    if (!Array.isArray(itens)) return res.status(400).json({ erro: "Itens inválidos" });
    try {
        const conn = await dbMySQL.getConnection();
        for (const item of itens) {
            await conn.query(
                `UPDATE almo_solicitacoes_itens SET quantidade = ? WHERE solicitacao_id = ? AND codigo_produto = ?`,
                [item.quantidade, id, item.codigo_produto]
            );
        }
        conn.release();
        res.json({ sucesso: true });
    } catch (err) {
        res.status(500).json({ erro: "Erro interno ao atualizar os itens" });
    }
});

// 3. Rota PATCH para APROVAR/REJEITAR
app.patch("/api/almoxarifado/almo-solicitacoes/:id/aprovar", async (req, res) => {
    const { id } = req.params;
    const { status, obs_gestor, itens } = req.body;
    const conn = await dbMySQL.getConnection();

    try {
        await conn.beginTransaction();

        // 1. Atualiza cabeçalho
        await conn.query("UPDATE almo_solicitacoes SET status = ?, obs_gestor = ? WHERE id = ?", [status, obs_gestor, id]);

        // 2. Atualiza itens (SQL CORRIGIDO PARA LINHA ÚNICA)
        for (const item of itens) {
            const itemStatus = item.quantidade > 0 ? 'ATENDIDO' : 'EXCLUIDO';
            
            // 🚨 AQUI ESTAVA O ERRO: Usamos aspas duplas e linha única agora
            await conn.query(
                "UPDATE almo_solicitacoes_itens SET quantidade = ?, status_gestor = ? WHERE solicitacao_id = ? AND codigo_produto = ?",
                [item.quantidade, itemStatus, id, item.codigo_produto]
            );
        }

        // 3. Atualiza Estoque se Atendido
        if (status === "ATENDIDO") {
            for (const item of itens) {
                if (item.quantidade > 0) {
                    await conn.query(
                        "UPDATE almo_produtos SET saida = COALESCE(saida, 0) + ?, saldo = (COALESCE(entrada, 0) - (COALESCE(saida, 0) + ?)) WHERE codigo = ?",
                        [item.quantidade, item.quantidade, item.codigo_produto]
                    );
                }
            }
        }

        await conn.commit();
        res.json({ sucesso: true });
    } catch (err) {
        await conn.rollback();
        console.error("Erro na aprovação:", err);
        res.status(500).json({ erro: "Erro ao processar aprovação" });
    } finally {
        conn.release();
    }
});

// ----------------------------------------------------------------------
// 🟢 OUTRAS ROTAS AUXILIARES
// ----------------------------------------------------------------------

app.post("/api/entrada-manual", async (req, res) => {
    const { numero, itens } = req.body;
    if (!numero || !Array.isArray(itens) || itens.length === 0) return res.status(400).json({ erro: "Dados inválidos" });
    try {
        const conn = await dbMySQL.getConnection();
        const [jaExiste] = await conn.query("SELECT 1 FROM almo_saldos_importados WHERE numero_nota = ?", [numero]);
        if (jaExiste.length > 0) {
            conn.release();
            return res.status(400).json({ erro: "Esse número já foi lançado manualmente!" });
        }
        for (const item of itens) {
            await conn.query(`UPDATE almo_produtos SET entrada = entrada + ?, saldo = saldo + ? WHERE codigo = ?`, [item.quantidade, item.quantidade, item.codigo]);
        }
        await conn.query(`INSERT INTO almo_saldos_importados (numero_nota, importado_em) VALUES (?, NOW())`, [numero]);
        conn.release();
        res.json({ sucesso: true, totalItens: itens.length });
    } catch (err) {
        res.status(500).json({ erro: "Erro interno ao lançar entrada manual" });
    }
});

app.get("/api/almoxarifado/solicitacoes/locais", async (req, res) => {
    try {
        const conn = await dbMySQL.getConnection();
        const [locais] = await conn.query(`SELECT DISTINCT local FROM almo_solicitacoes WHERE local IS NOT NULL AND local != '' ORDER BY local ASC`);
        conn.release();
        res.json(locais);
    } catch (err) {
        res.status(500).json({ erro: "Erro ao buscar lista de locais" });
    }
});

const PORT = process.env.PORT || 3007;
app.get("/api/almoxarifado/anexos/:filename", (req, res) => {
    const { filename } = req.params;
    
    // Certifique-se de que UPLOAD_PATH está definido no topo do seu arquivo
    // const UPLOAD_PATH = "\\\\192.168.10.49\\Adriano\\almo_img"; 
    
    const caminhoCompleto = path.join(UPLOAD_PATH, filename);

    // Envia o arquivo para o navegador
    res.sendFile(caminhoCompleto, (err) => {
        if (err) {
            console.error("Erro ao enviar arquivo:", err);
            res.status(404).json({ erro: "Arquivo não encontrado ou inacessível." });
        }
    });
});
app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Servidor rodando na porta ${PORT}`);
});
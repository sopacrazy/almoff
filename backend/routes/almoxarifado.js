const express = require("express");
const router = express.Router();
const { sql, getPool } = require("../mssql");
const mysql = require("mysql2/promise");
require("dotenv").config();

// MSSQL (Protheus - já está certo)
const dbConfigMSSQL = {
  user: process.env.MSSQL_USER,
  password: process.env.MSSQL_PASSWORD,
  server: process.env.MSSQL_SERVER,
  database: process.env.MSSQL_DATABASE,
  options: {
    encrypt: process.env.MSSQL_ENCRYPT === "true",
    trustServerCertificate: process.env.MSSQL_TRUST_SERVER_CERT === "true",
  },
  pool: {
    max: parseInt(process.env.MSSQL_POOL_MAX),
    min: parseInt(process.env.MSSQL_POOL_MIN),
    idleTimeoutMillis: parseInt(process.env.MSSQL_POOL_IDLE_TIMEOUT),
  },
  connectionTimeout: parseInt(process.env.MSSQL_CONNECTION_TIMEOUT),
  requestTimeout: parseInt(process.env.MSSQL_REQUEST_TIMEOUT),
};

// MySQL remoto (ocorrencias)
const dbMySQL = mysql.createPool({
  host: process.env.OCORR_HOST,
  user: process.env.OCORR_USER,
  password: process.env.OCORR_PASSWORD,
  database: process.env.OCORR_DATABASE,
});

router.get("/importar-entradas", async (req, res) => {
  try {
    const pool = await getPool();
    const resultProdutos = await pool.request().query(`
      SELECT 
        B1_COD AS codigo,
        B1_DESC AS descricao,
        B1_TIPO AS tipo,
        B1_UM AS unidade,
        B1_GRUPO AS grupo,
        B1_SEGUM AS segunda_unidade
      FROM SB1140
      WHERE D_E_L_E_T_ = '' 
        AND B1_FILIAL = ''
        AND B1_MSBLQL IN ('', '2')
        AND B1_COD LIKE 'MC%'
    `);
    const produtos = resultProdutos.recordset;

    const conn = await dbMySQL.getConnection();
    let totalImportado = 0;

    for (const item of produtos) {
      const [existe] = await conn.query(
        "SELECT 1 FROM almo_produtos WHERE codigo = ? LIMIT 1",
        [item.codigo]
      );

      if (existe.length === 0) {
        await conn.query(
          `INSERT INTO almo_produtos 
            (codigo, descricao, tipo, unidade, grupo, segunda_unidade, entrada, saida)
           VALUES (?, ?, ?, ?, ?, ?, 0, 0)`,
          [
            item.codigo,
            item.descricao,
            item.tipo,
            item.unidade,
            item.grupo,
            item.segunda_unidade,
          ]
        );
        totalImportado++;
      }
    }

    const [notasImportadas] = await conn.query(
      "SELECT numero_nota FROM almo_saldos_importados"
    );
    const notasIgnorar = notasImportadas.map((n) => n.numero_nota);

    let resultSaldos;
    const pool2 = await getPool();

    if (notasIgnorar.length === 0) {
      resultSaldos = await pool2.request().query(`
        SELECT 
          D1_DOC AS nota,
          D1_COD AS codigo,
          D1_QUANT AS quantidade
        FROM SD1140
        WHERE D_E_L_E_T_ = ''
          AND D1_FILIAL = '01'
          AND D1_COD LIKE 'MC%'
      `);
    } else {
      const notasParaIn = notasIgnorar.map((nota) => `'${nota}'`).join(",");

      resultSaldos = await pool2.request().query(`
        SELECT 
          D1_DOC AS nota,
          D1_COD AS codigo,
          D1_QUANT AS quantidade
        FROM SD1140
        WHERE D_E_L_E_T_ = ''
          AND D1_FILIAL = '01'
          AND D1_COD LIKE 'MC%'
          AND D1_DOC NOT IN (${notasParaIn})
      `);
    }

    const saldos = resultSaldos.recordset;
    const notasNovas = new Set();

    for (const item of saldos) {
      await conn.query(
        `UPDATE almo_produtos
         SET entrada = entrada + ?
         WHERE codigo = ?`,
        [item.quantidade, item.codigo]
      );

      notasNovas.add(item.nota);
    }

    for (const nota of notasNovas) {
      await conn.query(
        `INSERT INTO almo_saldos_importados (numero_nota) VALUES (?)`,
        [nota]
      );
    }

    res.json({
      sucesso: true,
      totalProdutosNovos: totalImportado,
      totalNotasProcessadas: notasNovas.size,
      totalEntradas: saldos.length,
    });
  } catch (err) {
    console.error("Erro ao importar entradas:", err);
    res.status(500).send("Erro ao importar dados");
  }
});

// routes/almoxarifado.js
router.get("/estoque-atual", async (req, res) => {
  try {
    const conn = await dbMySQL.getConnection();
    const [rows] = await conn.query(`
      SELECT 
        produto_codigo AS codigo,
        descricao,
        unidade,
        SUM(quantidade) AS saldo
      FROM almo_movimentacoes_estoque
      GROUP BY produto_codigo, descricao, unidade
    `);
    res.json(rows);
  } catch (err) {
    console.error("Erro ao buscar estoque:", err);
    res.status(500).send("Erro ao buscar estoque");
  }
});

router.get("/produtos", async (req, res) => {
  try {
    const conn = await dbMySQL.getConnection();
    const [produtos] = await conn.query(`
  SELECT 
    id,
    codigo,
    descricao,
    tipo,
    unidade,
    grupo,
    segunda_unidade,
    entrada,
    saida,
    converso,
    (entrada * converso - saida) AS saldo,
    minimo,
    estoque_critico
  FROM almo_produtos
  ORDER BY descricao ASC
`);
    conn.release();
    res.json(produtos);
  } catch (err) {
    console.error("Erro ao buscar produtos:", err);
    res.status(500).send("Erro ao buscar produtos");
  }
});

// routes/almoxarifado.js
router.put("/produtos/:codigo/estoque-critico", async (req, res) => {
  const { codigo } = req.params;
  const { estoque_critico } = req.body;

  try {
    const conn = await dbMySQL.getConnection();
    await conn.query(
      `UPDATE almo_produtos SET estoque_critico = ? WHERE codigo = ?`,
      [estoque_critico, codigo]
    );

    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao atualizar estoque crítico" });
  }
});

router.put("/produtos/:codigo/minimo", async (req, res) => {
  const { codigo } = req.params;
  const { minimo } = req.body;

  try {
    const conn = await dbMySQL.getConnection();
    await conn.query(`UPDATE almo_produtos SET minimo = ? WHERE codigo = ?`, [
      minimo,
      codigo,
    ]);

    res.json({ sucesso: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: "Erro ao atualizar mínimo" });
  }
});

router.post("/solicitacoes", async (req, res) => {
  const { usuario, local, dataEntrega, observacao, itens } = req.body;

  if (
    !usuario ||
    !local ||
    !dataEntrega ||
    !Array.isArray(itens) ||
    itens.length === 0
  ) {
    return res.status(400).json({ erro: "Dados incompletos ou inválidos" });
  }

  const conn = await dbMySQL.getConnection(); // ✅ agora usa o pool certo
  try {
    await conn.beginTransaction();

    // 1. Inserir solicitação
    const [result] = await dbMySQL.execute(
      `INSERT INTO almo_solicitacoes 
    (usuario, local, data_entrega, observacao, status, criado_em)
   VALUES (?, ?, ?, ?, 'PENDENTE', NOW())`,
      [usuario, local, dataEntrega, observacao]
    );

    const solicitacaoId = result.insertId;

    // 2. Inserir os itens
    for (const item of itens) {
      await conn.query(
        `INSERT INTO almo_solicitacoes_itens (solicitacao_id, codigo_produto, descricao_produto, quantidade)
         VALUES (?, ?, ?, ?)`,
        [solicitacaoId, item.codigo, item.produto, item.quantidade]
      );
    }

    await conn.commit();
    res.json({ sucesso: true, id: solicitacaoId });
  } catch (err) {
    await conn.rollback();
    console.error("Erro ao salvar solicitação:", err);
    res.status(500).json({ erro: "Erro interno ao salvar solicitação" });
  } finally {
    conn.release();
  }
});

router.get("/solicitacoes", async (req, res) => {
  try {
    const conn = await dbMySQL.getConnection();
    const [solicitacoes] = await conn.query(
      `SELECT id, usuario, local, data_entrega, status, criado_em
       FROM almo_solicitacoes
       ORDER BY criado_em DESC`
    );

    res.json(solicitacoes);
  } catch (err) {
    console.error("Erro ao buscar solicitações:", err);
    res.status(500).json({ erro: "Erro ao buscar solicitações" });
  }
});

router.get("/solicitacoes/:usuario", async (req, res) => {
  const { usuario } = req.params;

  try {
    const conn = await dbMySQL.getConnection();
    const [solicitacoes] = await conn.query(
      `SELECT id, usuario, local, data_entrega, status, criado_em
   FROM almo_solicitacoes
   WHERE usuario = ?
   ORDER BY criado_em DESC`,
      [usuario.toUpperCase()]
    );

    res.json(solicitacoes);
  } catch (err) {
    console.error("Erro ao buscar solicitações:", err);
    res.status(500).json({ erro: "Erro ao buscar solicitações" });
  }
});

router.get("/solicitacoes/:id/itens", async (req, res) => {
  const { id } = req.params;

  try {
    const conn = await dbMySQL.getConnection();
    const [itens] = await conn.query(
      `SELECT codigo_produto, descricao_produto, quantidade
       FROM almo_solicitacoes_itens
       WHERE solicitacao_id = ?`,
      [id]
    );

    res.json(itens);
  } catch (err) {
    console.error("Erro ao buscar itens da solicitação:", err);
    res.status(500).json({ erro: "Erro ao buscar itens da solicitação" });
  }
});

router.put("/solicitacoes/:id/itens", async (req, res) => {
  const { id } = req.params;
  const { itens } = req.body;

  if (!Array.isArray(itens)) {
    return res.status(400).json({ erro: "Itens inválidos" });
  }

  try {
    const conn = await dbMySQL.getConnection();

    for (const item of itens) {
      await conn.query(
        `UPDATE almo_solicitacoes_itens
         SET quantidade = ?
         WHERE solicitacao_id = ? AND codigo_produto = ?`,
        [item.quantidade, id, item.codigo_produto]
      );
    }

    res.json({ sucesso: true });
  } catch (err) {
    console.error("Erro ao atualizar itens da solicitação:", err);
    res.status(500).json({ erro: "Erro interno ao atualizar os itens" });
  }
});

router.patch("/almo-solicitacoes/:id/aprovar", async (req, res) => {
  const { id } = req.params;
  const { status, observacao, itens, obs_gestor } = req.body;

  const conn = await dbMySQL.getConnection();
  try {
    await conn.beginTransaction();

    // Atualiza a solicitação
    await conn.query(
      `UPDATE almo_solicitacoes 
       SET status = ?, obs_gestor = ? 
       WHERE id = ?`,
      [status, obs_gestor, id]
    );

    // Atualiza cada item
    for (const item of itens) {
      // 1. Atualiza a quantidade na tabela de itens da solicitação
      await conn.query(
        `UPDATE almo_solicitacoes_itens 
         SET quantidade = ? 
         WHERE solicitacao_id = ? AND codigo_produto = ?`,
        [item.quantidade, id, item.codigo_produto]
      );

      // 2. Atualiza a tabela de produtos: soma na coluna 'saida' e subtrai no 'saldo'
      await conn.query(
        `UPDATE almo_produtos 
         SET 
           saida = COALESCE(saida, 0) + ?,
           saldo = COALESCE(saldo, 0) - ?
         WHERE codigo = ?`,
        [item.quantidade, item.quantidade, item.codigo_produto]
      );
    }

    await conn.commit();
    conn.release();

    res.json({ sucesso: true });
  } catch (err) {
    await conn.rollback();
    console.error("Erro ao aprovar solicitação:", err);
    res.status(500).json({ erro: "Erro ao aprovar solicitação" });
  }
});

// routes/almoxarifado.js
router.post("/entrada-manual", async (req, res) => {
  const { numero, itens } = req.body;

  if (!numero || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: "Dados inválidos" });
  }

  try {
    const conn = await dbMySQL.getConnection();

    // Verifica se essa nota já foi lançada manualmente
    const [jaExiste] = await conn.query(
      "SELECT 1 FROM almo_saldos_importados WHERE numero_nota = ?",
      [numero]
    );

    if (jaExiste.length > 0) {
      return res.status(400).json({
        erro: "Esse número já foi lançado manualmente!",
      });
    }

    // 1. Atualizar saldo dos produtos (campo entrada)
    for (const item of itens) {
      await conn.query(
        `UPDATE almo_produtos
         SET entrada = entrada + ?
         WHERE codigo = ?`,
        [item.quantidade, item.codigo]
      );
    }

    // 2. Inserir o número na tabela de controle
    await conn.query(
      `INSERT INTO almo_saldos_importados (numero_nota, importado_em) VALUES (?, NOW())`,
      [numero]
    );

    res.json({ sucesso: true, totalItens: itens.length });
  } catch (err) {
    console.error("Erro ao lançar entrada manual:", err);
    res.status(500).json({ erro: "Erro interno ao lançar entrada manual" });
  }
});

module.exports = router;

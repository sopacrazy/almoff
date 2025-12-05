const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const dbOcorrencias = require("../dbOcorrencias");

router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const [rows] = await dbOcorrencias.execute(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );

    const user = rows[0];

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Usuário não encontrado" });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      return res
        .status(401)
        .json({ success: false, message: "Credenciais inválidas" });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        origem: user.origem,
        podeTrocarLocal: user.podeTrocarLocal,
        tipo: user.tipo,
      },
      token: "mock_token_aqui", // coloque JWT aqui se for usar
    });
  } catch (err) {
    console.error("Erro no login:", err);
    res
      .status(500)
      .json({ success: false, message: "Erro interno no servidor" });
  }
});

module.exports = router;

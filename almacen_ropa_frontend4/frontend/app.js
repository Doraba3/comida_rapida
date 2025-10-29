const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());

// CORS
app.use(cors({
  origin: "http://127.0.0.1:5500",
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));

const pool = require("./db/pool");
const SECRET = process.env.SECRET;

// ========================
// Registro
// ========================
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      return res.status(400).json({ error: "Faltan datos" });

    const [existing] = await pool.query("SELECT * FROM users WHERE username = ?", [username]);
    if (existing.length > 0)
      return res.status(400).json({ error: "Usuario ya existe" });

    const hashed = await bcrypt.hash(password, 10);
    await pool.query("INSERT INTO users (username, password, role) VALUES (?, ?, 'cliente')", [username, hashed]);

    res.json({ message: "Usuario registrado correctamente" });
  } catch (err) {
    console.error("Error en /register:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// ========================
// Login
// ========================
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    const [rows] = await pool.query("SELECT * FROM users WHERE username = ?", [username]);
    if (rows.length === 0) return res.status(400).json({ error: "Usuario no encontrado" });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) return res.status(401).json({ error: "Contraseña incorrecta" });

    const token = jwt.sign({ id: user.id, role: user.role }, SECRET, { expiresIn: "2h" });
    res.json({ token, role: user.role });
  } catch (err) {
    console.error("Error en /login:", err);
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// ========================
// Middleware de autenticación
// ========================
function verificarToken(req, res, next) {
  const header = req.headers["authorization"];
  const token = header && header.split(" ")[1];
  if (!token) return res.status(403).json({ error: "Token requerido" });

  jwt.verify(token, SECRET, (err, user) => {
    if (err) return res.status(401).json({ error: "Token inválido" });
    req.user = user;
    next();
  });
}

// ========================
// Ejemplos protegidos
// ========================
app.get("/perfil", verificarToken, (req, res) => {
  res.json({ id: req.user.id, role: req.user.role });
});

app.get("/admin-only", verificarToken, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ error: "Acceso denegado" });

  res.json({ message: "Bienvenido, administrador" });
});

// ========================
// Inicializar servidor
// ========================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`✅ Servidor corriendo en http://localhost:${PORT}`));

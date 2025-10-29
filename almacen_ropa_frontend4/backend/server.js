const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
require("dotenv").config();

const pool = require("./db/pool"); // conexión MySQL
const SECRET = process.env.SECRET;

const app = express();

// =====================
// MIDDLEWARES BÁSICOS
// =====================
app.use(express.json());
// Servir imágenes del folder "uploads"
app.use("/uploads", express.static(path.join(__dirname, "uploads")));


// =====================
// CORS CONFIG
// =====================
app.use(
  cors({
    origin: "http://127.0.0.1:5500", // tu frontend (Live Server)
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);

// =====================
// CONFIGURACIÓN MULTER (para subir imágenes)
// =====================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// =====================
// TEST CONEXIÓN DB
// =====================
app.get("/ping", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT 1 AS result");
    res.json({ message: "✅ Conexión MySQL exitosa", result: rows });
  } catch (err) {
    console.error("❌ Error en conexión DB:", err);
    res.status(500).json({ error: "Error de conexión a la base de datos" });
  }
});

// =====================
// REGISTER
// =====================
app.post("/register", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: "Faltan datos" });

    const [existing] = await pool.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );
    if (existing.length > 0)
      return res.status(400).json({ error: "Usuario ya existe" });

    const hashed = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (username, password, role) VALUES (?, ?, 'cliente')",
      [username, hashed]
    );

    res.json({ message: "Usuario registrado correctamente" });
  } catch (err) {
    console.error("❌ Error en /register:", err);
    res.status(500).json({ error: "Error en registro" });
  }
});

// =====================
// LOGIN
// =====================
app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE username = ?",
      [username]
    );

    if (rows.length === 0)
      return res.status(400).json({ error: "Usuario no encontrado" });

    const user = rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid)
      return res.status(401).json({ error: "Contraseña incorrecta" });

    const token = jwt.sign({ id: user.id, role: user.role }, SECRET, {
      expiresIn: "2h",
    });

    res.json({
      message: "Login exitoso",
      token,
      role: user.role,
    });
  } catch (err) {
    console.error("❌ Error en /login:", err);
    res.status(500).json({ error: "Error en login" });
  }
});

// =====================
// CRUD PRODUCTOS
// =====================

// Obtener todos los productos
app.get("/api/products", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM productos ORDER BY id DESC");
    res.json(rows);
  } catch (err) {
    console.error("❌ Error al obtener productos:", err);
    res.status(500).json({ error: "Error al obtener productos" });
  }
});

// Crear producto con imagen
app.post("/api/products", upload.single("image"), async (req, res) => {
  try {
    const { name, cat, price, available } = req.body;
    const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!name || !price)
      return res.status(400).json({ error: "Nombre y precio son obligatorios" });

    const [result] = await pool.query(
      "INSERT INTO productos (name, cat, price, image, available) VALUES (?, ?, ?, ?, ?)",
      [name, cat || "Sin categoría", price, imagePath, available ?? 1]
    );

    res.json({
      id: result.insertId,
      message: "✅ Producto creado exitosamente con imagen",
      image: imagePath,
    });
  } catch (err) {
    console.error("❌ Error al crear producto:", err);
    res.status(500).json({ error: "Error al crear producto" });
  }
});

// Eliminar producto
app.delete("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query("DELETE FROM productos WHERE id = ?", [id]);
    res.json({ message: "🗑️ Producto eliminado correctamente" });
  } catch (err) {
    console.error("❌ Error al eliminar producto:", err);
    res.status(500).json({ error: "Error al eliminar producto" });
  }
});
// =====================
// REGISTRO DE PEDIDOS
// =====================
app.post("/api/orders", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { nombre, direccion, barrio, medio_pago, productos } = req.body;

    if (!nombre || !direccion || !medio_pago || !productos || productos.length === 0) {
      return res.status(400).json({ error: "Faltan datos para registrar el pedido." });
    }

    // Calcular total
    const total = productos.reduce((acc, p) => acc + p.price, 0);

    await conn.beginTransaction();

    // Insertar pedido
    const [pedidoResult] = await conn.query(
      "INSERT INTO pedidos (nombre_cliente, direccion, barrio, medio_pago, total) VALUES (?, ?, ?, ?, ?)",
      [nombre, direccion, barrio, medio_pago, total]
    );

    const pedidoId = pedidoResult.insertId;

    // Insertar detalle
    const detalleData = productos.map(p => [pedidoId, p.name, p.price]);
    await conn.query(
      "INSERT INTO pedido_detalle (id_pedido, nombre_producto, precio) VALUES ?",
      [detalleData]
    );

    await conn.commit();
    res.json({ message: "✅ Pedido guardado correctamente", pedidoId });
  } catch (err) {
    await conn.rollback();
    console.error("❌ Error al guardar pedido:", err);
    res.status(500).json({ error: "Error al guardar pedido" });
  } finally {
    conn.release();
  }
});

// =====================
// OBTENER MÉTRICAS
// =====================
app.get("/api/metrics", async (req, res) => {
  try {
    const [[{ total_pedidos }]] = await pool.query("SELECT COUNT(*) AS total_pedidos FROM pedido_detalle");
    const [[{ total_ventas }]] = await pool.query("SELECT IFNULL(SUM(total),0) AS total_ventas FROM pedidos");
    const [[{ total_clientes }]] = await pool.query("SELECT COUNT(DISTINCT nombre_cliente) AS total_clientes FROM pedidos");
    res.json({ total_pedidos, total_ventas, total_clientes });
  } catch (err) {
    console.error("❌ Error al obtener métricas:", err);
    res.status(500).json({ error: "Error al obtener métricas" });
  }
});

// =====================
// OBTENER PEDIDOS
// =====================
app.get("/api/orders", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM pedidos ORDER BY fecha DESC");
    res.json(rows);
  } catch (err) {
    console.error("❌ Error al obtener pedidos:", err);
    res.status(500).json({ error: "Error al obtener pedidos" });
  }
});

// =====================
// ACTUALIZAR ESTADO
// =====================
app.put("/api/orders/:id", async (req, res) => {
  try {
    const { estado } = req.body;
    const { id } = req.params;

    await pool.query("UPDATE pedidos SET estado = ? WHERE id = ?", [estado, id]);
    res.json({ message: "✅ Estado del pedido actualizado" });
  } catch (err) {
    console.error("❌ Error al actualizar pedido:", err);
    res.status(500).json({ error: "Error al actualizar pedido" });
  }
});

app.delete("/api/orders", async (req, res) => {
  try {
    await pool.query("DELETE FROM pedido_detalle");
    await pool.query("DELETE FROM pedidos");
    res.json({ message: "🧹 Todos los pedidos eliminados correctamente" });
  } catch (err) {
    console.error("❌ Error al limpiar pedidos:", err);
    res.status(500).json({ error: "Error al limpiar pedidos" });
  }
});


// =====================
// ARRANQUE SERVIDOR
// =====================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () =>
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`)
);

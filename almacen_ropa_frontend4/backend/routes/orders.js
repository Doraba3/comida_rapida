const express = require("express");
const router = express.Router();
const pool = require("../db/pool");

// ✅ Obtener todos los pedidos
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM pedidos");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener pedidos" });
  }
});

// ✅ Crear pedido
router.post("/", async (req, res) => {
  const { client, items, subtotal, tax, shipping, total, status } = req.body;

  try {
    const [result] = await pool.query(
      "INSERT INTO orders (client, items, subtotal, tax, shipping, total, status) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [client, JSON.stringify(items), subtotal, tax || 0, shipping || 0, total, status]
    );

    res.json({ id: result.insertId, client, items, subtotal, tax, shipping, total, status });
  } catch (err) {
    res.status(500).json({ error: "Error al crear pedido" });
  }
});

// ✅ Obtener pedido por ID
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM orders WHERE id=?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Pedido no encontrado" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener pedido" });
  }
});

// ✅ Actualizar pedido
router.put("/:id", async (req, res) => {
  const { client, items, subtotal, tax, shipping, total, status } = req.body;
  try {
    await pool.query(
      "UPDATE orders SET client=?, items=?, subtotal=?, tax=?, shipping=?, total=?, status=? WHERE id=?",
      [client, JSON.stringify(items), subtotal, tax, shipping, total, status, req.params.id]
    );
    res.json({ message: "Pedido actualizado" });
  } catch (err) {
    res.status(500).json({ error: "Error al actualizar pedido" });
  }
});

// ✅ Eliminar pedido
router.delete("/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM orders WHERE id=?", [req.params.id]);
    res.json({ message: "Pedido eliminado" });
  } catch (err) {
    res.status(500).json({ error: "Error al eliminar pedido" });
  }
});

module.exports = router;

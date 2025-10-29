const express = require("express");
const router = express.Router();
const pool = require("../db/pool");

// ✅ Obtener todos los clientes
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM clientes");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener clientes" });
  }
});

// ✅ Crear cliente
router.post("/", async (req, res) => {
  const { name, phone, address } = req.body;
  try {
    const [result] = await pool.query(
      "INSERT INTO clients (name, phone, address) VALUES (?, ?, ?)",
      [name, phone, address]
    );
    res.json({ id: result.insertId, name, phone, address });
  } catch (err) {
    res.status(500).json({ error: "Error al crear cliente" });
  }
});

// ✅ Obtener cliente por ID
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM clients WHERE id=?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Cliente no encontrado" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Error al obtener cliente" });
  }
});

// ✅ Actualizar cliente
router.put("/:id", async (req, res) => {
  const { name, phone, address } = req.body;
  try {
    await pool.query(
      "UPDATE clients SET name=?, phone=?, address=? WHERE id=?",
      [name, phone, address, req.params.id]
    );
    res.json({ message: "Cliente actualizado" });
  } catch (err) {
    res.status(500).json({ error: "Error al actualizar cliente" });
  }
});

// ✅ Eliminar cliente
router.delete("/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM clients WHERE id=?", [req.params.id]);
    res.json({ message: "Cliente eliminado" });
  } catch (err) {
    res.status(500).json({ error: "Error al eliminar cliente" });
  }
});

module.exports = router;

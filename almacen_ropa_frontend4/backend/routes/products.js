const express = require('express');
const router = express.Router();
const db = require('../db'); // conexión a tu base de datos

// Obtener todos los productos
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM productos ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener productos' });
  }
});

// Crear un nuevo producto
router.post('/', async (req, res) => {
  try {
    const { nombre, descripcion, cantidad, precio, imagen } = req.body;

    const [result] = await db.query(
      'INSERT INTO productos (nombre, descripcion, cantidad, precio, imagen) VALUES (?, ?, ?, ?, ?)',
      [nombre, descripcion, cantidad, precio, imagen]
    );

    res.json({ id: result.insertId, message: 'Producto creado exitosamente' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear producto' });
  }
});

module.exports = router;

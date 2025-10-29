// test.js (crear en backend/)
const pool = require("./db/pool");

(async () => {
  try {
    const [rows] = await pool.query("SELECT 1 AS ok");
    console.log("✅ Conexión exitosa:", rows);
  } catch (err) {
    console.error("❌ Error conexión:", err);
  }
})();

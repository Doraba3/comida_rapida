document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;

  try {
    const response = await fetch("http://localhost:4000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await response.json();

    if (response.ok) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);

      if (data.role === "admin") {
        // 👇 Redirige al archivo local del frontend (no al backend)
        window.location.href = "index-admin.html";
      } else {
        window.location.href = "index-user.html";
      }
    } else {
      alert(data.error || "Error en inicio de sesión");
    }
  } catch (error) {
    console.error("Error:", error);
    alert("No se pudo conectar con el servidor");
  }
});

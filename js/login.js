// Lógica de la pantalla de inicio de sesión
(function () {
  if (Auth.isLoggedIn()) {
    window.location.replace(CONFIG.HOME_PAGE);
    return;
  }

  const form = document.getElementById("loginForm");
  const card = document.getElementById("loginCard");
  const error = document.getElementById("error");

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    const user = form.user.value.trim();
    const pass = form.pass.value;

    if (Auth.login(user, pass)) {
      window.location.href = CONFIG.HOME_PAGE;
      return;
    }

    error.textContent = "Usuario o contraseña incorrectos. Revisa los datos e intenta de nuevo.";
    card.classList.remove("shake");
    void card.offsetWidth;
    card.classList.add("shake");
  });
})();

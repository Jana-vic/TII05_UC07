<?php include 'includes/header.php'; ?>
<main class='container-form'>
  <section class='card-form card-form-pequeno'>
    <div class='cabecalho-form'>
      <h2>Entrar no Solidariza</h2>
      <p>Acesse sua conta para acompanhar ou registrar suas doações.</p>
    </div>
    <form id="form-login"class="formulario"method="POST" action="action/auth_login.php">
      <div class="grupo-input">
        <label for="email-login">Email:</label>
        <input type="email" id="email-login" name="email"placeholder="Digite seu email"autocomplete="current-email" required>
      </div>
      <div class="grupo-input">
        <label for="senha-login">Senha:</label>
        <input type="password" id="senha-login" name="senha"placeholder="Digite sua senha"autocomplete="current-password" required>
      </div>
     <div class="grupo-input"></div>
      <button type="submit" class="btn-sustentavel btn-bloco">Entrar</button>
    </form>
    <div class="rodape-form">
      <p>Não tem uma conta? <a href="cadastro.php">Cadastre-se</a></p>
    </div>
  </section>

</main>

<?php include 'includes/footer.php'; ?>
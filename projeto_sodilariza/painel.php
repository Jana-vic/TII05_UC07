<?php

require_once 'includes/protege_rota.php';

include_once 'includes/header.php';
?>

<main class="conteudo-principal" style="padding:50px 20px; min-height: 75vh;">
  <section class="conteudo-principal" style="max-width:900px;margin:0 auto;">
    <div class="cabecalho-form" style="text-align: left;">
      <h2>Bem-vindo(a), <?php echo htmlspecialchars($_SESSION['usuario_nome']); ?>!</h2>
      <p>
        Você está autenticado como:
        <strong><?php echo htmlspecialchars(ucfirst($_SESSION['usuario_nivel'])); ?></strong>
      </p>
    </div>
    <div class="alerta alerta-sucesso">
      Esta página está protegida por <code>includes/protege_rota.php</code>.<br>
      Aqui vamos exibir suas doações e o gerenciamento de campanhas.
    </div>
    <div style="display:flex;gap:15px;flex-wrap:wrap;margin-top:20px">
      <a href="index.php#campanhas" class="btn-sustentavel">Campanhas Ativas</a>
      <a href="actions/auth_logout.php" class="link-entrar" style="padding: 12px 20px;">Sair da conta</a>
    </div>
  </section>
</main>

<?php include_once 'includes/footer.php'; ?>

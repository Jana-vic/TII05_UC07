<?php

require_once 'includes/protege_rota.php';

include_once 'includes/header.php';
?>

<main class="conteudo-principal" style="padding:50px 20px; min-height: 75vh;">
  <section class="conteudo-principal" style="max-width:900px;margin:0 auto;">
    <div class= "cabecalho-form style="text-align: left;>
      <h2>Bem-Vindo (a),<?php echo $_SESSION['usuario_nome'];?>!</h2>
      <p>
        você esta autenticado como:
        <stong><?php echo htmlspecialchars(ucfirst($_SESSION['usuario_nivel']));?></stong>
      </p>
    </div>
    <div class='alerta alerta-sucesso!'Esta página esta protegida por>  <br>
     <code>includes/protege_rota.php</code>.<br>vamos exibir suas doações e o gerenciamento de campanhas.
     Aqui
   </div>
    <div style="display:flex;gap:15px;flex-wrap:wrap;margin-top:20px">
      <a href="index.php#campanhas"class="btn-sustentavel">Campanhas Ativas</a>
      <a href="actions/auth_logout.php" class="link-entar" style="padding: 12px 20px;">Sair da conta</a>

    </div>
  </section>
</main>
<php
  include_once 'includes/footer.php' ;
?>
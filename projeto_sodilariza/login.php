<?php include 'includes/header.php'; ?>
<main class='container-form'>
  <section class='card-form card-form-pequeno'>
    <div class='cabecalho-form'>
      <h2>Entrar no Solidariza</h2>
      <p>Acesse sua conta para acompanhar ou registrar suas doações.</p>
    </div>
    <?php
        $mensagemSucesso = [
            'cadastro' => 'Cadastro realizado com sucesso! Faça login para acessar sua conta.',
            'logout' => 'Você saiu da sua conta.'
        ];

        $texto = $mensagemSucesso[$_GET['sucesso'] ?? ''] ?? '';

        if($texto){
            echo "<div class='alerta alerta-sucesso'>".htmlspecialchars($texto)."</div>";
        }
    ?>
    <?php
        if(isset($_GET['erro'])){
            $mensagensErro = [
                'credenciais'=>'E-mail ou senha incorretos',
                'campos_vazios'=>'Preencha e-mail e senha',
                'acesso_negado'=>'Faça login para continuar',
                'sistema'=>'Erro ao tentar autenticar,tente novamente mais tarde.'
            ];
            $textoErro = $mensagensErro[$_GET['erro']] ?? 'Não foi possivel realizar o login';
            echo "<div class='alerta alerta-erro texto-erro'>".htmlspecialchars($textoErro)."</div>";
        }
    ?>
    <form id="form-login" class="formulario" method="POST" action="actions/auth_login.php">
      <div class="grupo-input">
        <label for="email-login">Email:</label>
        <input type="email" id="email-login" name="email" placeholder="Digite seu email" autocomplete="email" required>
      </div>
      <div class="grupo-input">
        <label for="senha-login">Senha:</label>
        <input type="password" id="senha-login" name="senha" placeholder="Digite sua senha" autocomplete="current-password" required>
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
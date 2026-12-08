<?php session_start(); ?>
<?php include 'includes/header.php'; ?>

<main class = 'conteudo-principal'>

    <?php if(isset($_SESSION['usuario_nome'])): ?>
        <div class = 'alerta alerta-sucesso texto-sucesso'>Olá, <?php echo htmlspecialchars($_SESSION['usuario_nome']); ?>! Login realizado com sucesso.</div>
    <?php endif; ?>

    <section class = 'hero-section'>

        <div class = 'hero-textos'>
            <h1>A Solidariedade move o mundo, faça parte deste ciclo</h1>
            <p>Conectando quem deseja ajudar com as campanhas de arrecadação que mais precisam. Doe roupas, móveis, alimentos e tempo</p>

            <div class = 'hero-botoes'>
                <a href="#" class ='btn-sustentavel btn-grande'>Quero doar</a>
                <a href="#" class ='btn-secundario btn-grande'>Ver campanhas</a>
            </div>

        </div>

        <div class = 'hero-imagem'>
            <img src="assets/img/hero.jpeg" alt="Imagem de um projeto voluntariado com pessoas ajudando">
        </div>

    </section>

    <section class = 'como-funciona'>

        <h3>Como Funciona</h3>

        <div class = 'cards-passos'>

            <div class = 'card'>
                <h4>1. Cadastre-se</h4>
                <p>Crie sua conta informando seu CPF. Nós organizamos a logística para você.</p>
            </div>

            <div class = 'card'>
                <h4>2. Escolha a causa</h4>
                <p>Navegue pelas campanhas ativas e escolha onde sua doação fará diferença.</p>
            </div>

            <div class = 'card'>
                <h4>3. Solidarize-se</h4>
                <p>A ONG aprova seu item e planeja a coleta. Sustentabilidade e apoio social em só um lugar.</p>
            </div>

        </div>

    </section>

    <section class = 'campanhas'></section>

    <section id = 'campanhas' class = 'vitrine-campanhas'>
        <div class = 'cabecalho-secao'>
            <h3>Campanhas Ativas</h3>
            <p>Escoçha a causa e faça diferençao hoje memso</p>
        </div>
        <div class = 'grid-campanhas'>
            <article class = 'card-campanha'>
                <span class = 'badge-stats ativa'>Ativa</span>
                <h4>Campanha do agasalho</h4>
                <p class = 'descricao-campanha'>Arrecadação de roupas de inverno, cobertores e calçados em bom estado para famílias em situação de vulnerabilidade.</p>
                <div class = 'rodape-card'>
                    <a href="cadastro.php" class = 'btn-bloco btn-sustentavel'>Quero doar</a>
                </div>
            </article>
            <article class = 'card-campanha'>
                <span class = 'badge-stats ativa'>Ativa</span>
                <h4>Cestas básicas solidária</h4>
                <p class = 'descricao-campanha'> Arrecadação de cestas básicas para famílias em situação de vulnerabilidade.</p>
                <div class = 'rodape-card'>
                    <a href="cadastro.php" class = 'btn-bloco btn-sustentavel'>Quero doar</a>
                </div>
            </article>
            <article class = 'card-campanha'>
                <span class = 'badge-stats ativa'>Ativa</span>
                <h4>Móveis que transformam</h4>
                <p class = 'descricao-campanha'>Doe móveis usados e eletrodomésticos em bom estado para famílias em situação de vulnerabilidade.</p>
                <div class = 'rodape-card'>
                    <a href="cadastro.php" class = 'btn-bloco btn-sustentavel'>Quero doar</a>
                </div>
            </article>
        </div>
    </section>

</main>

<?php include 'includes/footer.php'; ?>

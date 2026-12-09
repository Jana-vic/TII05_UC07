<?php
session_start();
require_once 'config/conexao.php';

$campanhas = [];
$erroCarregamento = false;

try {
    $sql = "SELECT id, titulo, descricao, status_campanha
            FROM campanhas
            WHERE status_campanha = 'ativa'
            ORDER BY id DESC";
    $stmt = $pdo->query($sql);
    $campanhas = $stmt->fetchAll(PDO::FETCH_ASSOC);
} catch (PDOException $erro) {
    error_log('Erro ao carregar campanhas: ' . $erro->getMessage());
    $erroCarregamento = true;
}

include_once 'includes/header.php';
?>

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
            Escolha sua campanha e faça a diferença.
        </div>
        <?php if($erroCarregamento):?>
         <div class="alerta alerta-erro">
            Não foi possivel carregar as campanhas no momento,tente mais tarde.
         </div>
    <?php elseif(empty($campanhas)):?>
        <div class="estado-vazio">
            Nenhuma campanha ativa no momento,volte mais tarde.
        </div>
        <?php else : ?>
                <div class="grid-campanhas">
            <?php foreach ($campanhas as $campanha): ?>
                <article class="card-campanha">
                    <span class="badge-stats ativa"><?php echo htmlspecialchars(ucfirst($campanha['status_campanha'])); ?></span>
                    <h4><?php echo htmlspecialchars($campanha['titulo']); ?></h4>
                    <p class="descricao-campanha"><?php echo htmlspecialchars($campanha['descricao']); ?></p>
                    <div class="rodape-card">
                        <a href="doar.php? campanha_id=<?php echo $campanha['id'];?>" class="btn-bloco btn-sustentavel">Quero doar</a>
                    </div>
                </article>
            <?php endforeach; ?>
        </div>
        <?php endif; ?>
</main>

<?php include 'includes/footer.php'; ?>

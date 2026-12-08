<?php
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('location: ../login.php');
    exit;
}

require_once '../config/conexao.php';

$email = filter_var(trim($_POST['email'] ?? ''), FILTER_SANITIZE_EMAIL);
$senha = $_POST['senha'] ?? '';

if (empty($email) || empty($senha)) {
    header('location: ../login.php?erro=campos_vazios');
    exit;
}
try{

 $sql = 'SELECT id,nome,email,senha,nivel_acesso
        FROM tb_usuarios
        WHERE email = :email';

        $stmt =$pdo->prepare($sql);
        $stmt->execute([':email' => $email]);
        $usuario = $stmt->fetch(PDO::FETCH_ASSOC);


    if (!$usuario || !password_verify($senha, $usuario['senha'])) {
        header('location: ../login.php?error=credenciais');
        exit;
    }

    session_start();
    session_regenerate_id(true);
    $_SESSION['usuario_id'] = $usuario['id'];
    $_SESSION['usuario_nome'] = $usuario['nome'];
    $_SESSION['usuario_email'] = $usuario['email'];
    $_SESSION['usuario_nivel'] = $usuario['nivel_acesso'];

    header('location: ../painel.php');
    exit;


} catch (PDOException $erro) {
    error_log('Erro no login: ' . $erro->getMessage());
    header('location: ../login.php?erro=sistema');
    exit;
}
?>

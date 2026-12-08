<?php

// echo'<pre>';
// print_r($_POST);
// echo'</pre>';
// exit;


    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        header('location: ../cadastro.php');
        exit;
    }

    require_once '../config/conexao.php';

    $nome = trim($_POST['nome'] ?? '');
    $email = filter_var(trim($_POST['email'] ?? ''), FILTER_VALIDATE_EMAIL) ;
    $senha = trim($_POST['senha'] ?? '');
    $confirma_senha = trim($_POST['confirmar_senha'] ?? '');

    $cep = preg_replace('/\D/', '', $_POST['cep'] ?? '');
    $logradouro = trim($_POST['logradouro'] ?? '');
    $bairro = trim($_POST['bairro'] ?? '');
    $cidade = trim($_POST['localidade'] ?? '');
    $uf = strtoupper(trim($_POST['uf'] ?? ''));

    if (empty($nome) || empty($email) || empty($senha) || empty($confirma_senha) || empty($cep) || empty($logradouro) || empty($bairro) || empty($cidade) || empty($uf)) {
        header('location: ../cadastro.php?erro=campos_obrigatorios');
        exit;
    }

    if(!filter_var($email, FILTER_VALIDATE_EMAIL)){
        header('location: ../cadastro.php?erro=email_invalido');
        exit;
    }

    if(strlen($senha) < 6) {
        header('location: ../cadastro.php?erro=senha_curta');
        exit;
    }

    if($senha !== $confirma_senha) {
        header('location: ../cadastro.php?erro=senhas_diferentes');
        exit;
    }

    if(strlen($cep) !== 8 || strlen($uf) !== 2) {
        header('location: ../cadastro.php?erro=endereco_invalido');
        exit;
    }

    try{
        $sqlVerifica = "SELECT id FROM tb_usuarios WHERE email = :email limit 1";
        $smtVerifica = $pdo->prepare($sqlVerifica);
        $smtVerifica->execute([':email' => $email]);

        if($smtVerifica->fetch()){
            header('location: ../cadastro.php?erro=email_existente');
            exit;
        }

        $senhaHash = password_hash($senha, PASSWORD_DEFAULT);

        $sqlInsert = "INSERT INTO tb_usuarios (nome, email, senha, cep, logradouro, bairro, localidade, uf) VALUES (:nome, :email, :senha, :cep, :logradouro, :bairro, :cidade, :uf)";
        $sqlInsert = $pdo->prepare($sqlInsert);
        $sqlInsert->execute([
            ':nome' => $nome,
            ':email' => $email,
            ':senha' => $senhaHash,
            ':cep' => $cep,
            ':logradouro' => $logradouro,
            ':bairro' => $bairro,
            ':cidade' => $cidade,
            ':uf' => $uf
        ]);
        header('location: ../login.php?sucesso=cadastro');
        exit;

    } catch (PDOException $erro){
        error_log('Erro no cadastro do usuário: ' . $erro->getMessage());
        header('location: ../cadastro.php?erro=sistema');
        exit;
    }

?>

 
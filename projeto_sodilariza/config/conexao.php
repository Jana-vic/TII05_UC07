<?php

$host = 'localhost';
$usuario = 'root';
$senha = '';
$banco = 'solidariza';
$charset = 'utf8mb4';

$opcoes = [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false,
];

$conectado = false;
$ultimoErro = '';

foreach ([3307, 3306] as $porta) {
    try {
        $dns = "mysql:host=$host;port=$porta;dbname=$banco;charset=$charset";
        $pdo = new PDO($dns, $usuario, $senha, $opcoes);
        $conectado = true;
        break;
    } catch (PDOException $erro) {
        $ultimoErro = $erro->getMessage();
    }
}

if (!$conectado) {
    error_log($ultimoErro);
    die('Erro ao conectar ao banco de dados');
}

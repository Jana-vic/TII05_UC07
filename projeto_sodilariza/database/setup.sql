CREATE DATABASE IF NOT EXISTS solidariza CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE solidariza;

CREATE TABLE IF NOT EXISTS tb_usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL,
    cep CHAR(8) NOT NULL,
    logradouro VARCHAR(255),
    bairro VARCHAR(255),
    localidade VARCHAR(255),
    uf CHAR(2),
    nivel_acesso ENUM('doador','admin') NOT NULL DEFAULT 'doador',
    data_cadastro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS campanhas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    descricao TEXT NOT NULL,
    status_campanha ENUM('ativa','inativa') DEFAULT 'ativa',
    data_criacao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS doacoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    campanha_id INT NOT NULL,
    item_descricao VARCHAR(255) NOT NULL,
    quantidade INT NOT NULL,
    status_logistica ENUM('pendente','aprovado','coletado') NOT NULL DEFAULT 'pendente',
    data_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (usuario_id) REFERENCES tb_usuarios(id),
    FOREIGN KEY (campanha_id) REFERENCES campanhas(id)
);

INSERT INTO campanhas (titulo, descricao) VALUES
('Campanha do agasalho', 'Arrecadação de roupas de inverno, cobertores e calçados em bom estado para famílias em situação de vulnerabilidade.'),
('Cestas básicas solidária', 'Arrecadação de cestas básicas para famílias em situação de vulnerabilidade.'),
('Móveis que transformam', 'Doe móveis usados e eletrodomésticos em bom estado para famílias em situação de vulnerabilidade.');

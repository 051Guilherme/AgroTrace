CREATE DATABASE IF NOT EXISTS agrotrace
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE agrotrace;

CREATE TABLE produtores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  senha_hash VARCHAR(100) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_produtores_email UNIQUE (email)
) ENGINE = InnoDB;

CREATE TABLE propriedades (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  produtor_id INT UNSIGNED NOT NULL,
  nome VARCHAR(120) NOT NULL,
  municipio VARCHAR(120) NOT NULL,
  exibir_localizacao BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_propriedades_produtor
    FOREIGN KEY (produtor_id) REFERENCES produtores (id)
) ENGINE = InnoDB;

CREATE TABLE talhoes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  propriedade_id INT UNSIGNED NOT NULL,
  nome VARCHAR(120) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_talhoes_propriedade
    FOREIGN KEY (propriedade_id) REFERENCES propriedades (id)
) ENGINE = InnoDB;

CREATE TABLE lotes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  talhao_id INT UNSIGNED NOT NULL,
  cultura VARCHAR(80) NOT NULL,
  variedade VARCHAR(80) NULL,
  token_publico CHAR(32) NOT NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_lotes_token_publico UNIQUE (token_publico),
  CONSTRAINT fk_lotes_talhao
    FOREIGN KEY (talhao_id) REFERENCES talhoes (id)
) ENGINE = InnoDB;

CREATE TABLE eventos_lote (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lote_id INT UNSIGNED NOT NULL,
  sequencia INT UNSIGNED NOT NULL,
  client_uuid CHAR(36) NOT NULL,
  tipo ENUM('plantio', 'adubacao', 'irrigacao', 'defensivo', 'colheita', 'outro', 'correcao') NOT NULL,
  corrige_evento_id INT UNSIGNED NULL,
  data_evento DATETIME NOT NULL,
  sincronizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  dados_canonicos TEXT NOT NULL,
  hash_anterior CHAR(64) NOT NULL,
  hash_atual CHAR(64) NOT NULL,
  CONSTRAINT uq_eventos_lote_sequencia UNIQUE (lote_id, sequencia),
  CONSTRAINT uq_eventos_client_uuid UNIQUE (client_uuid),
  CONSTRAINT fk_eventos_lote
    FOREIGN KEY (lote_id) REFERENCES lotes (id),
  CONSTRAINT fk_eventos_corrige_evento
    FOREIGN KEY (corrige_evento_id) REFERENCES eventos_lote (id),
  INDEX idx_eventos_lote_data (lote_id, data_evento),
  INDEX idx_eventos_tipo (tipo)
) ENGINE = InnoDB;

CREATE TABLE etiquetas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lote_id INT UNSIGNED NOT NULL,
  gerada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_etiquetas_lote
    FOREIGN KEY (lote_id) REFERENCES lotes (id)
) ENGINE = InnoDB;

CREATE TABLE verificacoes_integridade (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  lote_id INT UNSIGNED NOT NULL,
  integra BOOLEAN NOT NULL,
  sequencia_falha INT UNSIGNED NULL,
  verificado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_verificacoes_lote
    FOREIGN KEY (lote_id) REFERENCES lotes (id),
  INDEX idx_verificacoes_lote_data (lote_id, verificado_em)
) ENGINE = InnoDB;

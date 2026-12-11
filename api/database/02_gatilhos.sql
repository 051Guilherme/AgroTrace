USE agrotrace;

DROP TRIGGER IF EXISTS trg_eventos_lote_bloqueia_update;
DROP TRIGGER IF EXISTS trg_eventos_lote_bloqueia_delete;

CREATE TRIGGER trg_eventos_lote_bloqueia_update
BEFORE UPDATE ON eventos_lote
FOR EACH ROW
SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Eventos não podem ser alterados. Registre um evento de correção.';

CREATE TRIGGER trg_eventos_lote_bloqueia_delete
BEFORE DELETE ON eventos_lote
FOR EACH ROW
SIGNAL SQLSTATE '45000'
  SET MESSAGE_TEXT = 'Eventos não podem ser excluídos. Registre um evento de correção.';

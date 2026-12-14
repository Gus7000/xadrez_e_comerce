-- Pix real via Mercado Pago (tabela pagamento, herança SINGLE_TABLE). Deve bater com o
-- mapeamento JPA de Pagamento/PagamentoPix: em produção o Hibernate só valida o esquema.
-- No dev o Hibernate (drop-and-create) já cria estas colunas antes do Flyway; por isso
-- tudo usa IF NOT EXISTS. O identificador_transacao existente guarda o id do Mercado Pago.
ALTER TABLE pagamento ADD COLUMN IF NOT EXISTS gateway VARCHAR(20);
ALTER TABLE pagamento ADD COLUMN IF NOT EXISTS valor_cobrado NUMERIC(38, 2);
ALTER TABLE pagamento ADD COLUMN IF NOT EXISTS pix_copia_cola VARCHAR(1000);
ALTER TABLE pagamento ADD COLUMN IF NOT EXISTS pix_qr_base64 VARCHAR(20000);
ALTER TABLE pagamento ADD COLUMN IF NOT EXISTS pix_expira_em TIMESTAMP(6) WITH TIME ZONE;

-- Pagamentos anteriores a esta versão eram todos simulados.
UPDATE pagamento SET gateway = 'SIMULADO' WHERE gateway IS NULL;

-- Webhook e reconciliação procuram o pagamento pelo id do gateway.
CREATE INDEX IF NOT EXISTS idx_pagamento_gateway_transacao
    ON pagamento (gateway, identificadorTransacao);

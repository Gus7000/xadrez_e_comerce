-- =============================================================================
-- Catálogo de demonstração (cópia do src/main/resources/import.sql usado no dev).
-- Só insere quando APP_SEED_DEMO=true (placeholder do Flyway seed_demo) no PRIMEIRO
-- start de um banco novo: a migration fica registrada como aplicada mesmo desligada.
-- Ao alterar o import.sql, atualize também este arquivo (mesmo conteúdo dentro do DO).
-- =============================================================================
DO $seed$
BEGIN
  IF lower('${seed_demo}') <> 'true' THEN
    RAISE NOTICE 'Catálogo de demonstração desligado (APP_SEED_DEMO != true).';
    RETURN;
  END IF;

    -- Fabricantes
    insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Gabriel', '11.222.333/0001-81', '(63) 99999-1121', '2026-04-09 08:00:00');
    insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Xadrez Brasil', '04.252.011/0001-10', '(61) 3333-4444', '2026-04-09 08:05:00');
    insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Chess Master', '60.746.948/0001-12', '(11) 2222-5555', '2026-04-09 08:06:00');
    insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Royal Chess', '33.000.167/0001-01', '(21) 98888-7777', '2026-04-09 08:07:00');
    insert into fabricante (nome, cnpj, telefone, data_cadastro) values ('Estratégia Jogos', '11.444.777/0001-61', '(31) 8765-4321', '2026-04-09 08:08:00');

    -- Materiais
    insert into material (nome, data_cadastro) values ('madeira', '2026-04-09 08:10:00');
    insert into material (nome, data_cadastro) values ('vidro', '2026-04-09 08:10:00');
    insert into material (nome, data_cadastro) values ('mármore', '2026-04-09 08:10:00');

    -- Tabuleiros
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('8x8', 50.00, 1, 1, '2026-04-09 08:20:00');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('10x10', 75.00, 2, 2, '2026-04-09 08:20:00');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('8x8 premium', 120.00, 3, 3, '2026-04-09 08:20:00');

    -- Peças: 6 tipos × 2 cores × 3 materiais = 36 peças
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 1, 3.5, 5.0, '2026-04-09 08:30:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 2, 3.5, 5.0, '2026-04-09 08:30:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 3, 3.5, 5.0, '2026-04-09 08:30:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 1, 3.5, 5.0, '2026-04-09 08:30:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 2, 3.5, 5.0, '2026-04-09 08:30:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 3, 3.5, 5.0, '2026-04-09 08:30:00');

    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 1, 3.5, 7.0, '2026-04-09 08:31:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 2, 3.5, 7.0, '2026-04-09 08:31:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 3, 3.5, 7.0, '2026-04-09 08:31:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 1, 3.5, 7.0, '2026-04-09 08:31:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 2, 3.5, 7.0, '2026-04-09 08:31:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 3, 3.5, 7.0, '2026-04-09 08:31:00');

    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 1, 3.5, 6.0, '2026-04-09 08:32:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 2, 3.5, 6.0, '2026-04-09 08:32:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 3, 3.5, 6.0, '2026-04-09 08:32:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 1, 3.5, 6.0, '2026-04-09 08:32:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 2, 3.5, 6.0, '2026-04-09 08:32:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 3, 3.5, 6.0, '2026-04-09 08:32:00');

    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 1, 3.5, 6.5, '2026-04-09 08:33:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 2, 3.5, 6.5, '2026-04-09 08:33:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 3, 3.5, 6.5, '2026-04-09 08:33:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 1, 3.5, 6.5, '2026-04-09 08:33:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 2, 3.5, 6.5, '2026-04-09 08:33:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 3, 3.5, 6.5, '2026-04-09 08:33:00');

    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 1, 3.5, 6.0, '2026-04-09 08:34:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 2, 3.5, 6.0, '2026-04-09 08:34:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 3, 3.5, 6.0, '2026-04-09 08:34:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 1, 3.5, 6.0, '2026-04-09 08:34:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 2, 3.5, 6.0, '2026-04-09 08:34:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 3, 3.5, 6.0, '2026-04-09 08:34:00');

    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 1, 3.5, 4.0, '2026-04-09 08:35:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 2, 3.5, 4.0, '2026-04-09 08:35:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 3, 3.5, 4.0, '2026-04-09 08:35:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 1, 3.5, 4.0, '2026-04-09 08:35:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 2, 3.5, 4.0, '2026-04-09 08:35:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 3, 3.5, 4.0, '2026-04-09 08:35:00');

    -- Kits de peças
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (80.00, 1, '2026-04-09 08:40:00');
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (90.00, 2, '2026-04-09 08:41:00');

    -- Itens dos kits
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 1, 1, '2026-04-09 08:42:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 4, 1, '2026-04-09 08:42:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 7, 2, '2026-04-09 08:42:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 13, 2, '2026-04-09 08:42:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 19, 2, '2026-04-09 08:42:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (1, 31, 8, '2026-04-09 08:42:00');

    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 2, 1, '2026-04-09 08:43:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 5, 1, '2026-04-09 08:43:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 8, 2, '2026-04-09 08:43:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 14, 2, '2026-04-09 08:43:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 20, 2, '2026-04-09 08:43:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (2, 32, 8, '2026-04-09 08:43:00');


    -- RELÓGIO 1 (Digital)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (1, 'R2D2', '10x8x3', 80.00, 1, '2026-04-09 08:50:00');

    insert into relogio_digital (id, incremento, display_duplo, tem_buzzer)
    values (1, 1, true, true);

    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (1, 'SIMPLES');


    -- RELÓGIO 2 (Digital)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (2, 'R2D3', '12x9x4', 85.00, 2, '2026-04-09 08:51:00');

    insert into relogio_digital (id, incremento, display_duplo, tem_buzzer)
    values (2, 2, true, false);

    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (2, 'DELAY');

    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (2, 'FISCHER');
    -- Relógios Analógicos

    -- RELÓGIO 3 (Analógico)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (3, 'R2D4', '8x8x2', 60.00, 3, '2026-04-09 08:52:00');

    insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo)
    values (3, true, false, 1); -- CORDA


    -- RELÓGIO 4 (Analógico)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (4, 'R2D5', '7x7x1.5', 70.00, 4, '2026-04-09 08:53:00');

    insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo)
    values (4, true, true, 2); -- QUARTZ

    -- Jogos xadrez (custoProducao calculado manualmente: kitPeca + tabuleiro + relogio)
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Jogo Clássico Madeira', 449.90, 'Jogo completo com kit clássico e tabuleiro de madeira', 12, 1, 1, 1, 210.00, '2026-04-09 09:00:00');

    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Jogo Premium Mármore', 899.90, 'Jogo completo premium para coleção e torneio', 4, 2, 3, 3, 270.00, '2026-04-09 09:01:00');

    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, custo_producao, data_cadastro)
    values ('Jogo Básico', 299.90, 'Jogo simples sem relógio incluso', 20, 1, 2, 155.00, '2026-04-09 09:02:00');

    -- Cupons de desconto (um de cada tipo)
    insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro)
    	values ('FIXO', 'CUPOM_FIXO_10', '2026-12-31', true, 100, 0, false, 10.0, '2026-05-01 10:00:00');

    insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro)
    	values ('PERCENTUAL', 'CUPOM_PERCENT_15', '2026-12-31', true, 50, 0, true, 15.0, '2026-05-01 10:05:00');

    insert into cupom_desconto (tipo, codigo, data_validade, ativo, uso_maximo, usos_realizados, por_usuario, valor, data_cadastro)
    	values ('FRETEGRATIS', 'CUPOM_FRETE', '2026-12-31', true, null, 0, false, 0.0, '2026-05-01 10:10:00');

    -- Ajusta sequência do id para relogio após inserts explícitos
    PERFORM setval(pg_get_serial_sequence('relogio','id'), COALESCE((SELECT MAX(id) FROM relogio), 1));


    -- =====================================================================
    -- Catálogo de demonstração (acrescentado): 11 conjuntos a mais, 14 no total.
    -- Só acrescenta linhas; ids e linhas anteriores não mudam. Nomes sem marcas reais.
    -- =====================================================================
    -- Materiais novos (ids 4 e 5)
    insert into material (nome, data_cadastro) values ('resina', '2026-04-10 08:00:00');
    insert into material (nome, data_cadastro) values ('vinil', '2026-04-10 08:00:00');
    -- Tabuleiros novos (ids 4 a 9)
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('45 x 45 cm', 95.00, 1, 4, '2026-04-10 08:10:00');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('50 x 50 cm', 210.00, 3, 5, '2026-04-10 08:10:01');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('51 x 51 cm (enrolável)', 35.00, 5, 2, '2026-04-10 08:10:02');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('40 x 40 cm', 140.00, 2, 3, '2026-04-10 08:10:03');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('55 x 55 cm', 160.00, 1, 1, '2026-04-10 08:10:04');
    insert into tabuleiro (tamanho, custo_producao, id_material, id_fabricante, data_cadastro) values ('35 x 35 cm (dobrável)', 45.00, 1, 5, '2026-04-10 08:10:05');
    -- Peças de resina, padrão de torneio (ids 37 a 48): 6 tipos × 2 cores
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 1, 4, 3.8, 9.5, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 1, 4, 3.8, 9.5, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 2, 4, 3.5, 8.5, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 2, 4, 3.5, 8.5, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 3, 4, 3.3, 5.5, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 3, 4, 3.3, 5.5, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 4, 4, 3.0, 6.8, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 4, 4, 3.0, 6.8, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 5, 4, 3.2, 6.0, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 5, 4, 3.2, 6.0, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (1, 6, 4, 2.8, 4.8, '2026-04-10 08:20:00');
    insert into peca (cor, tipo, id_material, diametro_cm, altura_cm, data_cadastro) values (2, 6, 4, 2.8, 4.8, '2026-04-10 08:20:00');
    -- Kits novos (ids 3 a 8), cada um com as 12 linhas tipo × cor e as quantidades oficiais
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (110.00, 4, '2026-04-10 08:30:00');
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (260.00, 5, '2026-04-10 08:30:01');
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (40.00, 2, '2026-04-10 08:30:02');
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (180.00, 3, '2026-04-10 08:30:03');
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (55.00, 1, '2026-04-10 08:30:04');
    insert into kit_peca (custo_producao, id_fabricante, data_cadastro) values (70.00, 5, '2026-04-10 08:30:05');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 4, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 1, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 10, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 7, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 16, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 13, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 22, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 19, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 28, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 25, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 34, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (3, 31, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 6, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 3, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 12, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 9, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 18, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 15, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 24, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 21, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 30, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 27, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 36, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (4, 33, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 38, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 37, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 40, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 39, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 42, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 41, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 44, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 43, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 46, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 45, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 48, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (5, 47, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 5, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 2, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 11, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 8, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 17, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 14, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 23, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 20, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 29, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 26, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 35, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (6, 32, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 38, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 37, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 40, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 39, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 42, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 41, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 44, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 43, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 46, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 45, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 48, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (7, 47, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 4, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 1, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 10, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 7, 1, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 16, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 13, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 22, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 19, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 28, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 25, 2, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 34, 8, '2026-04-10 08:31:00');
    insert into item_kit (kit_id, peca_id, quantidade, data_cadastro) values (8, 31, 8, '2026-04-10 08:31:00');
    -- Relógios novos (ids 5 a 8)
    -- RELÓGIO 5 (Digital)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (5, 'Sentinela', '17x10x5', 95.00, 2, '2026-04-10 08:40:00');
    insert into relogio_digital (id, incremento, display_duplo, tem_buzzer)
    values (5, 30, true, true);
    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (5, 'FISCHER');
    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (5, 'BRONSTEIN');
    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (5, 'DELAY');
    -- RELÓGIO 6 (Digital)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (6, 'Duelo', '15x9x4', 65.00, 3, '2026-04-10 08:41:00');
    insert into relogio_digital (id, incremento, display_duplo, tem_buzzer)
    values (6, 2, true, false);
    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (6, 'SIMPLES');
    insert into relogio_digital_modo_tempo (relogio_digital_id, modo_tempo)
    values (6, 'FISCHER');
    -- RELÓGIO 7 (Analógico)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (7, 'Pêndulo', '18x11x7', 120.00, 4, '2026-04-10 08:42:00');
    insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo)
    values (7, true, false, 1); -- CORDA
    -- RELÓGIO 8 (Analógico)
    insert into relogio (id, modelo, dimensoes, custo_producao, id_fabricante, data_cadastro)
    values (8, 'Metrônomo', '16x10x6', 90.00, 5, '2026-04-10 08:43:00');
    insert into relogio_analogico (id, tem_bandeira, necessita_pilha, mecanismo)
    values (8, true, true, 2); -- QUARTZ
    -- Jogos de xadrez novos (custoProducao = kitPeca + tabuleiro + relogio)
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, custo_producao, data_cadastro)
    values ('Conjunto Nogueira Clássico', 589.90, 'Tabuleiro de madeira de 45 cm com casas marchetadas e peças torneadas à mão. Para a mesa da sala, sem pressa.', 9, 3, 4, 205.00, '2026-04-10 09:00:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, custo_producao, data_cadastro)
    values ('Conjunto Viagem Dobrável', 249.90, 'Tabuleiro dobrável de 35 cm que guarda as próprias peças. Leve o jogo para a varanda, o parque ou a viagem.', 15, 8, 9, 115.00, '2026-04-10 09:01:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, custo_producao, data_cadastro)
    values ('Conjunto Cristal Fumê', 739.90, 'Peças de vidro jateado sobre tabuleiro de vidro fumê. Uma peça de decoração que também se joga.', 0, 6, 7, 320.00, '2026-04-10 09:02:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, custo_producao, data_cadastro)
    values ('Conjunto Carrara', 1490.00, 'Tabuleiro de mármore de 50 cm e peças esculpidas no mesmo mármore. Peso e presença para uma partida de família.', 2, 4, 5, 470.00, '2026-04-10 09:03:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Salão de Clube', 799.90, 'Madeira de 45 cm, peças robustas e relógio analógico de corda com bandeira: o jogo dos clubes de bairro.', 6, 8, 4, 7, 285.00, '2026-04-10 09:04:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Mármore e Corda', 1890.00, 'Mármore polido com relógio analógico a quartzo. Para quem quer ouvir o tique-taque a cada lance.', 3, 4, 5, 8, 560.00, '2026-04-10 09:05:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Café Literário', 949.90, 'Tabuleiro de 55 cm em madeira escura, peças clássicas e relógio analógico. Feito para longas tardes de partida.', 7, 3, 8, 4, 340.00, '2026-04-10 09:06:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Torneio Oficial', 389.90, 'Tabuleiro enrolável de vinil de 51 cm, peças de resina no padrão de competição e relógio digital com Fischer e Bronstein.', 30, 5, 6, 5, 170.00, '2026-04-10 09:07:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Torneio Clube', 459.90, 'Resina de competição, tabuleiro enrolável e relógio digital simples de configurar. Pronto para o campeonato do clube.', 1, 7, 6, 6, 155.00, '2026-04-10 09:08:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Mestre Digital', 1190.00, 'Madeira de 55 cm com peças pesadas e relógio digital de torneio. Para treinar em casa como se joga no salão.', 5, 3, 8, 5, 365.00, '2026-04-10 09:09:00');
    insert into jogo_xadrez (nome, preco, descricao, estoque_disponivel, id_kit_peca, id_tabuleiro, id_relogio, custo_producao, data_cadastro)
    values ('Conjunto Vidro Noturno', 869.90, 'Vidro escuro, peças translúcidas e relógio digital com delay e Fischer. Moderno sem perder a elegância.', 8, 6, 7, 2, 405.00, '2026-04-10 09:10:00');
    -- Ajusta de novo a sequência do id de relogio (relógios 5 a 8 entraram com id explícito)
    PERFORM setval(pg_get_serial_sequence('relogio','id'), COALESCE((SELECT MAX(id) FROM relogio), 1));
END
$seed$;

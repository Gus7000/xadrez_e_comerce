-- Estados e cidades base para os endereços
insert into estado (uf, nome, data_cadastro) values ('TO', 'Tocantins', '2026-04-09 07:50:00');
insert into estado (uf, nome, data_cadastro) values ('SP', 'São Paulo', '2026-04-09 07:51:00');
insert into cidade (nome, codigo_ibge, estado_id, data_cadastro) values ('Palmas', '1721000', 1, '2026-04-09 07:52:00');
insert into cidade (nome, codigo_ibge, estado_id, data_cadastro) values ('São Paulo', '3550308', 2, '2026-04-09 07:53:00');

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
SELECT setval(pg_get_serial_sequence('relogio','id'), COALESCE((SELECT MAX(id) FROM relogio), 1));


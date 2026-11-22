-- Seed de dados para demonstracao do Gambito Store.
--
-- Pre-requisito: os usuarios precisam existir no Keycloak e estar sincronizados
-- na tabela usuario. A sincronizacao pode ser feita acessando /admin/usuarios.
-- Execute a partir da pasta backend do projeto:
--  sed -n '1,$p' scripts/seed-demo-pedidos.sql | \
-- PGPASSWORD="sua_senha" psql \
--  -h localhost \
--  -U topicos1 \
--  -d topicos1db
--
-- O script e idempotente: depois da primeira execucao, nao duplica os pedidos.

SELECT EXISTS (
    SELECT 1 FROM pagamento
    WHERE identificadortransacao LIKE 'DEMO-PIX-%'
) AS demo_seed_exists \gset

\if :demo_seed_exists
\echo 'Seed de demonstracao ja carregado; nada foi alterado.'
\quit
\endif

BEGIN;

DO $$
BEGIN
    IF (SELECT count(*) FROM usuario WHERE lower(email) IN (
        'janio@gmail.com', 'neto@joao.com', 'samuel@gmail.com'
    )) <> 3 THEN
        RAISE EXCEPTION 'Os tres usuarios de demonstracao precisam estar sincronizados na tabela usuario';
    END IF;

    IF (SELECT count(*) FROM jogo_xadrez WHERE nome IN (
        'Jogo Clássico Madeira', 'Jogo Premium Mármore', 'Jogo Básico'
    )) <> 3 THEN
        RAISE EXCEPTION 'Os tres conjuntos usados pela demonstracao precisam existir';
    END IF;

    IF (SELECT count(*) FROM cupom_desconto WHERE codigo IN (
        'CUPOM_FIXO_10', 'CUPOM_PERCENT_15', 'CUPOM_FRETE'
    )) <> 3 THEN
        RAISE EXCEPTION 'Os tres cupons usados pela demonstracao precisam existir';
    END IF;

    IF (SELECT count(*) FROM cidade WHERE codigo_ibge IN ('1702109', '1709500')) <> 2 THEN
        RAISE EXCEPTION 'As cidades usadas pelos enderecos de demonstracao precisam existir';
    END IF;

END $$;

UPDATE usuario
SET cadastro_completo = true,
    nome = CASE lower(email)
        WHEN 'neto@joao.com' THEN 'Neto'
        WHEN 'janio@gmail.com' THEN 'Janio'
        WHEN 'samuel@gmail.com' THEN 'Samuel'
    END,
    telefone = CASE lower(email)
        WHEN 'neto@joao.com' THEN '63999990001'
        WHEN 'janio@gmail.com' THEN '63999990002'
        WHEN 'samuel@gmail.com' THEN '63999990003'
    END,
    cpf = CASE lower(email)
        WHEN 'neto@joao.com' THEN '11111111101'
        WHEN 'janio@gmail.com' THEN '22222222202'
        WHEN 'samuel@gmail.com' THEN '33333333303'
    END
WHERE lower(email) IN ('janio@gmail.com', 'neto@joao.com', 'samuel@gmail.com');

-- Cria um endereco por cliente caso o banco tenha sido recriado.
INSERT INTO endereco (usuario_id, principal, rua, numero, bairro, cep, cidade_id, data_cadastro)
SELECT u.id, true, dados.rua, dados.numero, dados.bairro, dados.cep, c.id, CURRENT_TIMESTAMP
FROM (
    VALUES
        ('neto@joao.com', 'Avenida Santos Dumont', '11', 'Loteamento Manoel Gomes da Cunha', '77818010', '1702109'),
        ('janio@gmail.com', 'Rua 3', '7', 'Loteamento Jose Ferreira', '77823710', '1702109'),
        ('samuel@gmail.com', 'Rua 26', '1', 'Parque Residencial Nova Fronteira', '77420790', '1709500')
) AS dados(email, rua, numero, bairro, cep, codigo_ibge)
JOIN usuario u ON lower(u.email) = dados.email
JOIN cidade c ON c.codigo_ibge = dados.codigo_ibge
WHERE NOT EXISTS (
    SELECT 1 FROM endereco e WHERE e.usuario_id = u.id
);

DO $$
BEGIN
    IF (SELECT count(*) FROM endereco e JOIN usuario u ON u.id = e.usuario_id
        WHERE lower(u.email) IN ('janio@gmail.com', 'neto@joao.com', 'samuel@gmail.com')) <> 3 THEN
        RAISE EXCEPTION 'Nao foi possivel garantir um endereco para cada cliente';
    END IF;
END $$;

CREATE TEMP TABLE demo_pedidos (
    id bigint NOT NULL,
    email varchar(80) NOT NULL,
    status varchar(40) NOT NULL
) ON COMMIT DROP;

WITH dados(email, status, subtotal, desconto, frete, taxas, valortotal, cupom, jogo, quantidade, preco, nome) AS (
    VALUES
        ('neto@joao.com', 'AGUARDANDO_PAGAMENTO', 449.90, 0.00, 20.00, 22.50, 492.40, NULL,               'Jogo Clássico Madeira', 1, 449.90, 'Neto'),
        ('neto@joao.com', 'PAGO',                 899.90, 10.00, 20.00, 45.00, 954.90, 'CUPOM_FIXO_10',    'Jogo Premium Mármore', 1, 899.90, 'Neto'),
        ('neto@joao.com', 'ENTREGUE',             299.90, 44.99, 20.00, 15.00, 289.91, 'CUPOM_PERCENT_15', 'Jogo Básico', 1, 299.90, 'Neto'),
        ('neto@joao.com', 'ESTORNADO',            449.90, 0.00,  0.00, 22.50, 472.40, 'CUPOM_FRETE',      'Jogo Clássico Madeira', 1, 449.90, 'Neto'),
        ('janio@gmail.com', 'ENVIADO_PARA_ENTREGA', 899.90, 0.00, 20.00, 45.00, 964.90, NULL,               'Jogo Premium Mármore', 1, 899.90, 'Janio'),
        ('janio@gmail.com', 'CANCELADO',            299.90, 10.00, 20.00, 15.00, 324.90, 'CUPOM_FIXO_10',    'Jogo Básico', 1, 299.90, 'Janio'),
        ('janio@gmail.com', 'PAGO',                 449.90, 67.49, 20.00, 22.50, 424.91, 'CUPOM_PERCENT_15', 'Jogo Clássico Madeira', 1, 449.90, 'Janio'),
        ('janio@gmail.com', 'ENTREGUE',             299.90, 0.00, 20.00, 15.00, 334.90, NULL,               'Jogo Básico', 1, 299.90, 'Janio'),
        ('samuel@gmail.com', 'ESTORNADO',            899.90, 0.00, 20.00, 45.00, 964.90, NULL,               'Jogo Premium Mármore', 1, 899.90, 'Samuel'),
        ('samuel@gmail.com', 'AGUARDANDO_PAGAMENTO', 299.90, 10.00, 20.00, 15.00, 324.90, 'CUPOM_FIXO_10',    'Jogo Básico', 1, 299.90, 'Samuel'),
        ('samuel@gmail.com', 'ENVIADO_PARA_ENTREGA', 449.90, 67.49, 20.00, 22.50, 424.91, 'CUPOM_PERCENT_15', 'Jogo Clássico Madeira', 1, 449.90, 'Samuel'),
        ('samuel@gmail.com', 'ENTREGUE',             299.90, 0.00,  0.00, 15.00, 314.90, 'CUPOM_FRETE',      'Jogo Básico', 1, 299.90, 'Samuel')
), novos AS (
    INSERT INTO pedido (
        usuario_id, status, subtotal, desconto, frete, taxas, valortotal, cupom_id,
        rua, numero, complemento, bairro, cep, cidade, estado, nomedestinatario,
        codigoibge, uf, data_cadastro
    )
    SELECT u.id, d.status, d.subtotal, d.desconto, d.frete, d.taxas, d.valortotal,
           cpm.id, e.rua, e.numero, e.complemento, e.bairro, e.cep,
           cid.nome, est.nome, d.nome, cid.codigo_ibge, est.uf, CURRENT_TIMESTAMP
    FROM dados d
    JOIN usuario u ON lower(u.email) = d.email
    JOIN endereco e ON e.id = (SELECT min(e2.id) FROM endereco e2 WHERE e2.usuario_id = u.id)
    JOIN cidade cid ON cid.id = e.cidade_id
    JOIN estado est ON est.id = cid.estado_id
    LEFT JOIN cupom_desconto cpm ON cpm.codigo = d.cupom
    JOIN jogo_xadrez j ON j.nome = d.jogo
    RETURNING id, usuario_id, status
)
INSERT INTO demo_pedidos (id, email, status)
SELECT n.id, u.email, n.status
FROM novos n
JOIN usuario u ON u.id = n.usuario_id;

WITH dados(email, status, jogo, quantidade, preco) AS (
    VALUES
        ('neto@joao.com', 'AGUARDANDO_PAGAMENTO', 'Jogo Clássico Madeira', 1, 449.90),
        ('neto@joao.com', 'PAGO',                 'Jogo Premium Mármore', 1, 899.90),
        ('neto@joao.com', 'ENTREGUE',             'Jogo Básico', 1, 299.90),
        ('neto@joao.com', 'ESTORNADO',            'Jogo Clássico Madeira', 1, 449.90),
        ('janio@gmail.com', 'ENVIADO_PARA_ENTREGA', 'Jogo Premium Mármore', 1, 899.90),
        ('janio@gmail.com', 'CANCELADO',            'Jogo Básico', 1, 299.90),
        ('janio@gmail.com', 'PAGO',                 'Jogo Clássico Madeira', 1, 449.90),
        ('janio@gmail.com', 'ENTREGUE',             'Jogo Básico', 1, 299.90),
        ('samuel@gmail.com', 'ESTORNADO',            'Jogo Premium Mármore', 1, 899.90),
        ('samuel@gmail.com', 'AGUARDANDO_PAGAMENTO', 'Jogo Básico', 1, 299.90),
        ('samuel@gmail.com', 'ENVIADO_PARA_ENTREGA', 'Jogo Clássico Madeira', 1, 449.90),
        ('samuel@gmail.com', 'ENTREGUE',             'Jogo Básico', 1, 299.90)
)
INSERT INTO pedido_item (pedido_id, jogo_id, quantidade, precounitario, data_cadastro)
SELECT dp.id, j.id, d.quantidade, d.preco, CURRENT_TIMESTAMP
FROM dados d
JOIN demo_pedidos dp ON dp.email = d.email AND dp.status = d.status
JOIN jogo_xadrez j ON j.nome = d.jogo;

INSERT INTO pagamento (pedido_id, status, valor, identificadortransacao, dataconfirmacao, chavepix, dtype, data_cadastro)
SELECT dp.id,
       CASE WHEN dp.status = 'PAGO' THEN 'AUTORIZADO' ELSE 'ESTORNADO' END,
       p.valortotal,
       'DEMO-PIX-' || dp.id,
       CURRENT_TIMESTAMP,
       'demo@gambito.store',
       'PIX',
       CURRENT_TIMESTAMP
FROM demo_pedidos dp
JOIN pedido p ON p.id = dp.id
WHERE dp.status IN ('PAGO', 'ESTORNADO');

UPDATE cupom_desconto SET usos_realizados = COALESCE(usos_realizados, 0) + 3 WHERE codigo = 'CUPOM_FIXO_10';
UPDATE cupom_desconto SET usos_realizados = COALESCE(usos_realizados, 0) + 2 WHERE codigo = 'CUPOM_PERCENT_15';
UPDATE cupom_desconto SET usos_realizados = COALESCE(usos_realizados, 0) + 2 WHERE codigo = 'CUPOM_FRETE';

COMMIT;

SELECT 'Seed de demonstracao carregado com sucesso.' AS resultado;
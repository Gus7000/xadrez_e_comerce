# Protótipo Stitch — telas administrativas

Exportação do Google Stitch (Trabalho 01) usada como referência visual da área admin.
Cada pasta tem `screen.png` (imagem) e `code.html` (HTML + Tailwind gerado pelo Stitch).

| Pasta | Tela no Angular |
|---|---|
| `dashboard_administrativo_gambito_store` | `/admin/dashboard` |
| `gest_o_de_produtos_gambito_store` | `/admin/conjuntos` |
| `montagem_de_conjunto_gambito_store_admin` | `/admin/conjuntos/new` |
| `cadastro_de_componente_gambito_store_admin` | `/admin/componentes/*` |
| `gest_o_de_pedidos_kanban_gambito_store` | `/admin/pedidos` |
| `gest_o_de_cupons_gambito_store` | `/admin/cupons` |
| `gest_o_de_usu_rios_gambito_store_admin` | `/admin/usuarios` |
| `cadastros_auxiliares_gambito_store` | `/admin/auxiliares/*` |
| `earth_ink/DESIGN.md` | Paleta "Walnut & Paper" do admin (tema claro) |
| `heritage_chess_boutique/DESIGN.md` | Tipografia, formas e regras gerais (storefront escuro) |

Os HEX do admin foram levados para `frontend/src/material-theme.scss` e `frontend/src/styles.css` (tokens `--gb-*`).
Esta pasta também serve de fonte para o agente quando o MCP do Stitch não estiver disponível.

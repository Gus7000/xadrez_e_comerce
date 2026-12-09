# Créditos dos assets da intro 3D

Todos os assets desta pasta são de domínio público (CC0 1.0). Não há atribuição obrigatória,
mas registramos a origem de cada um.

| Arquivo | Origem | Autor | Licença | Processamento |
|---|---|---|---|---|
| `hand.glb` | [Posable anatomical right hand](https://www.innerscene.com/api/library/posable-anatomical-right-hand-f6098b4f/download) (Innerscene), derivada da base do MakeHuman | Innerscene / MakeHuman | CC0 1.0 | `gltf-transform optimize --compress meshopt --texture-compress webp --texture-size 1024` (506,7 KB → 91,5 KB). O original `hand-src.glb` não é versionado. |
| `buxo-diff.webp` | [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood) (Poly Haven), mapa *diffuse* 1K | Rob Tuytel | CC0 1.0 | Luminância remapeada para tons claros amarelados (buxo) com contraste reduzido; WebP q82. |
| `buxo-rough.webp` | Fine Grained Wood, *roughness* 1K | Rob Tuytel | CC0 1.0 | Tons de cinza, WebP q75. |
| `buxo-nor.webp` | Fine Grained Wood, *normal (OpenGL)* 1K | Rob Tuytel | CC0 1.0 | WebP q85. |
| `escura-diff.webp` | [Dark Wood](https://polyhaven.com/a/dark_wood) (Poly Haven), mapa *diffuse* 1K | Dario Barresi, Dimitrios Savva, Rico Cilliers | CC0 1.0 | WebP q80. |
| `escura-rough.webp` | Dark Wood, *roughness* 1K | idem | CC0 1.0 | Tons de cinza, WebP q70. |
| `escura-nor.webp` | Dark Wood, *normal (OpenGL)* 1K | idem | CC0 1.0 | WebP q80. |

As casas claras do tabuleiro reutilizam `buxo-diff.webp`/`buxo-nor.webp` com outra tonalidade
no material, para não baixar um segundo conjunto de texturas.

O peão não usa modelo baixado: é gerado em código (`LatheGeometry`) a partir de
`src/app/shared/logo/pawn-profile.ts`, o mesmo perfil que desenha o peão da logomarca.

A iluminação de reflexo usa `RoomEnvironment` do three.js (gerado em tempo de execução, sem HDRI).

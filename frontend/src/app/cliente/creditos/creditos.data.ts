/**
 * Créditos das fotos (Wikimedia Commons). Mesmos dados de docs/CREDITOS-IMAGENS.md: ao trocar uma
 * foto em scripts/seed-imagens/ ou public/editorial/, atualize os dois juntos.
 */
export interface Credito {
  readonly onde: string;
  readonly original: string;
  readonly origemUrl: string;
  readonly autor: string;
  readonly licenca: string;
  readonly licencaUrl: string | null;
  readonly alteracao: string | null;
}

/** Fotos de produto (ilustrativas; enviadas ao backend por scripts/seed-imagens.sh). */
export const CREDITOS_PRODUTO: readonly Credito[] = [
  { onde: 'Conjunto Jogo Clássico Madeira, foto principal', original: 'Chess game Staunton No. 6.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_game_Staunton_No._6.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Jogo Clássico Madeira, 2ª foto', original: 'Chess game Staunton No. 6 perfil view 8.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_game_Staunton_No._6_perfil_view_8.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Premium Mármore; tabuleiros de mármore', original: 'Staunton-d-pionnen.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Staunton-d-pionnen.jpg', autor: 'Koenb at Dutch Wikipedia', licenca: 'Domínio público', licencaUrl: null, alteracao: null },
  { onde: 'Conjunto Nogueira Clássico', original: 'Staunton chess set on a walnut and maple board.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Staunton_chess_set_on_a_walnut_and_maple_board.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Viagem Dobrável', original: 'Staunton chess set on a folding board, from above.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Staunton_chess_set_on_a_folding_board,_from_above.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Cristal Fumê; tabuleiros de vidro; kits de vidro', original: 'Glass chessboard (272996780).jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Glass_chessboard_(272996780).jpg', autor: 'Slip from Bucharest, Romania', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: 'etiqueta de preço ao fundo desfocada' },
  { onde: 'Conjunto Salão de Clube', original: 'Swedish chess set.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Swedish_chess_set.jpg', autor: 'Petey21', licenca: 'Domínio público', licencaUrl: null, alteracao: 'marca impressa no canto do tabuleiro desfocada' },
  { onde: 'Conjunto Café Literário', original: 'Ajedrez (8195473249).jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Ajedrez_(8195473249).jpg', autor: 'Juanedc from Zaragoza, España', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Torneio Oficial', original: 'Xadrez inicial 3.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Xadrez_inicial_3.jpg', autor: 'Luis Dantas', licenca: 'Domínio público', licencaUrl: null, alteracao: null },
  { onde: 'Conjunto Torneio Clube', original: 'Canada Water Chess Club 12 (16958825915).jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Canada_Water_Chess_Club_12_(16958825915).jpg', autor: 'Barney Moss from London, UK', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Mestre Digital', original: 'Modern Fianchetto Setup. Chess game Staunton No. 6.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Modern_Fianchetto_Setup._Chess_game_Staunton_No._6.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Conjunto Vidro Noturno', original: 'Crystal Chess (164948135).jpeg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Crystal_Chess_(164948135).jpeg', autor: 'Gerard Stańczak', licenca: 'CC BY 3.0', licencaUrl: 'https://creativecommons.org/licenses/by/3.0/deed.pt-br', alteracao: null },
  { onde: 'Tabuleiros de madeira', original: 'Chess game Staunton No. 6 perfil view 5.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_game_Staunton_No._6_perfil_view_5.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Tabuleiro de madeira 45 cm', original: 'Chess game Staunton No. 6 top view.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_game_Staunton_No._6_top_view.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Kit de peças de madeira', original: 'Aa wooden chessmen.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Aa_wooden_chessmen.jpg', autor: 'Anthony Appleyard (talk)', licenca: 'Domínio público', licencaUrl: null, alteracao: null },
  { onde: 'Kit de peças de madeira', original: 'Chess game Staunton No. 6 perfil view.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_game_Staunton_No._6_perfil_view.jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Relógios analógicos', original: 'Chess clock.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_clock.jpg', autor: 'Thomas Depenbusch', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: 'nome do fabricante nos mostradores desfocado' },
];

/** Fotos editoriais de ambiente (public/editorial/). */
export const CREDITOS_EDITORIAL: readonly Credito[] = [
  { onde: 'Foto larga logo depois da intro (catálogo)', original: 'Hands playing chess on a wooden board at home.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Hands_playing_chess_on_a_wooden_board_at_home.jpg', autor: 'Shixart1985', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: null },
  { onde: 'Painel "Casa" (Três aberturas)', original: 'Chess game in a cozy living room with a wooden board and blurred decor.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_game_in_a_cozy_living_room_with_a_wooden_board_and_blurred_decor.jpg', autor: 'Shixart1985', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: null },
  { onde: 'Painel "Clube" (Três aberturas)', original: 'Chess club slivnitsa.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_club_slivnitsa.jpg', autor: 'Biser Todorov', licenca: 'CC BY 4.0', licencaUrl: 'https://creativecommons.org/licenses/by/4.0/deed.pt-br', alteracao: null },
  { onde: 'Painel "Torneio" (Três aberturas)', original: 'Paul Morphy Memorial Chess Tournament 2012 16.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Paul_Morphy_Memorial_Chess_Tournament_2012_16.jpg', autor: 'dsb nola', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: null },
  { onde: 'Faixa "Onde se joga": Na calçada, no Brasil', original: 'Chess in Brazil (3243 69).jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_in_Brazil_(3243_69).jpg', autor: 'Wilfredo Rodríguez (Wilfredor)', licenca: 'CC0', licencaUrl: 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br', alteracao: null },
  { onde: 'Faixa "Onde se joga": No parque, em Isfahan', original: 'Old men playing chess in Isfahan.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Old_men_playing_chess_in_Isfahan.jpg', autor: 'Ivan Mlinaric from Slovenia', licenca: 'CC BY 2.0', licencaUrl: 'https://creativecommons.org/licenses/by/2.0/deed.pt-br', alteracao: null },
  { onde: 'Faixa "Onde se joga": No banco, Nova York, 1946', original: 'Two oldtimers playing chess on a Central Park bench in New York City, 05-1946 - NARA - 541889.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Two_oldtimers_playing_chess_on_a_Central_Park_bench_in_New_York_City,_05-1946_-_NARA_-_541889.jpg', autor: 'Autor desconhecido (U.S. National Archives, NARA 541889)', licenca: 'Domínio público', licencaUrl: null, alteracao: null },
  { onde: 'Faixa "Onde se joga": No café, pela manhã', original: 'Chess In The Morning (206999859).jpeg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Chess_In_The_Morning_(206999859).jpeg', autor: 'Rhum Hun', licenca: 'CC BY 3.0', licencaUrl: 'https://creativecommons.org/licenses/by/3.0/deed.pt-br', alteracao: null },
  { onde: 'Faixa "Onde se joga": Na praça, em Hong Kong', original: 'Tseung Kwan O Town Park Chess Area 201405.jpg', origemUrl: 'https://commons.wikimedia.org/wiki/File:Tseung_Kwan_O_Town_Park_Chess_Area_201405.jpg', autor: 'Wing1990hk', licenca: 'CC BY 3.0', licencaUrl: 'https://creativecommons.org/licenses/by/3.0/deed.pt-br', alteracao: null },
];

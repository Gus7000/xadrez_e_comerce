package br.unitins.tp1.xadrez.e.comerce.model;

/**
 * Quem pode ter imagens enviadas pelo admin. Define a entidade dona, a pasta
 * do bucket ("<pasta>/{id}/{uuid}.webp") e a mensagem de 404.
 */
public enum DonoImagem {
    TABULEIRO(Tabuleiro.class, "tabuleiros", "Tabuleiro não encontrado"),
    KIT_PECA(KitPeca.class, "kits", "Kit de peças não encontrado"),
    RELOGIO(Relogio.class, "relogios", "Relógio não encontrado"),
    JOGO_XADREZ(JogoXadrez.class, "conjuntos", "Conjunto não encontrado");

    private final Class<? extends DefaultEntity> entidade;
    private final String pasta;
    private final String mensagemNaoEncontrado;

    DonoImagem(Class<? extends DefaultEntity> entidade, String pasta, String mensagemNaoEncontrado) {
        this.entidade = entidade;
        this.pasta = pasta;
        this.mensagemNaoEncontrado = mensagemNaoEncontrado;
    }

    public Class<? extends DefaultEntity> entidade() {
        return entidade;
    }

    public String pasta() {
        return pasta;
    }

    public String mensagemNaoEncontrado() {
        return mensagemNaoEncontrado;
    }
}

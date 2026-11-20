package br.unitins.tp1.xadrez.e.comerce.repository;

// Apoio ao parâmetro "q" das listagens do admin (busca parcial, sem diferenciar maiúsculas)
final class Busca {

    private Busca() {
    }

    static boolean vazia(String q) {
        return q == null || q.isBlank();
    }

    static String like(String q) {
        return "%" + q.trim().toUpperCase() + "%";
    }
}

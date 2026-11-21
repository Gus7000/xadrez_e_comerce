package br.unitins.tp1.xadrez.e.comerce.service;

/**
 * Lê só a tag Orientation (0x0112) do EXIF de um JPEG, sem dependência
 * externa. Qualquer estrutura inesperada devolve 1 (= sem rotação): EXIF
 * malformado nunca impede o upload.
 */
final class OrientacaoExif {

    static final int NORMAL = 1;
    private static final int TAG_ORIENTACAO = 0x0112;

    private OrientacaoExif() {
    }

    static int ler(byte[] jpeg) {
        try {
            return lerOuFalhar(jpeg);
        } catch (RuntimeException e) {
            return NORMAL;
        }
    }

    private static int lerOuFalhar(byte[] b) {
        int i = 2; // depois do SOI (FF D8)
        while (i + 4 <= b.length) {
            if ((b[i] & 0xFF) != 0xFF) {
                return NORMAL;
            }
            int marcador = b[i + 1] & 0xFF;
            if (marcador == 0xD9 || marcador == 0xDA) { // EOI ou início dos dados (SOS): não há mais cabeçalhos
                return NORMAL;
            }
            int tamanho = u16(b, i + 2, true);
            int inicio = i + 4;
            if (marcador == 0xE1 && tamanho >= 8 && inicio + 6 <= b.length
                    && b[inicio] == 'E' && b[inicio + 1] == 'x' && b[inicio + 2] == 'i' && b[inicio + 3] == 'f'
                    && b[inicio + 4] == 0 && b[inicio + 5] == 0) {
                return lerTiff(b, inicio + 6, Math.min(b.length, i + 2 + tamanho));
            }
            i += 2 + tamanho;
        }
        return NORMAL;
    }

    /** Cabeçalho TIFF: "II" (little-endian) ou "MM" (big-endian), 42, offset do IFD0. */
    private static int lerTiff(byte[] b, int tiff, int fim) {
        boolean bigEndian;
        if (b[tiff] == 'M' && b[tiff + 1] == 'M') {
            bigEndian = true;
        } else if (b[tiff] == 'I' && b[tiff + 1] == 'I') {
            bigEndian = false;
        } else {
            return NORMAL;
        }
        if (u16(b, tiff + 2, bigEndian) != 42) {
            return NORMAL;
        }
        int ifd = tiff + (int) u32(b, tiff + 4, bigEndian);
        int entradas = u16(b, ifd, bigEndian);
        for (int n = 0; n < entradas; n++) {
            int e = ifd + 2 + n * 12;
            if (e + 12 > fim) {
                return NORMAL;
            }
            if (u16(b, e, bigEndian) == TAG_ORIENTACAO) {
                int valor = u16(b, e + 8, bigEndian); // tipo SHORT, valor no próprio campo
                return valor >= 1 && valor <= 8 ? valor : NORMAL;
            }
        }
        return NORMAL;
    }

    private static int u16(byte[] b, int i, boolean bigEndian) {
        return bigEndian ? ((b[i] & 0xFF) << 8) | (b[i + 1] & 0xFF)
                : ((b[i + 1] & 0xFF) << 8) | (b[i] & 0xFF);
    }

    private static long u32(byte[] b, int i, boolean bigEndian) {
        return bigEndian
                ? ((long) (b[i] & 0xFF) << 24) | ((b[i + 1] & 0xFF) << 16) | ((b[i + 2] & 0xFF) << 8) | (b[i + 3] & 0xFF)
                : ((long) (b[i + 3] & 0xFF) << 24) | ((b[i + 2] & 0xFF) << 16) | ((b[i + 1] & 0xFF) << 8) | (b[i] & 0xFF);
    }
}

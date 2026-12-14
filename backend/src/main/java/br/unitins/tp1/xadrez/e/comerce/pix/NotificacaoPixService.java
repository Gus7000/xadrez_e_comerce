package br.unitins.tp1.xadrez.e.comerce.pix;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;

import org.jboss.logging.Logger;

import br.unitins.tp1.xadrez.e.comerce.model.Pagamento;
import br.unitins.tp1.xadrez.e.comerce.repository.PagamentoRepository;
import br.unitins.tp1.xadrez.e.comerce.service.PagamentoService;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

/**
 * Webhook e reconciliação do Pix do Mercado Pago. Nunca confia no corpo da notificação:
 * consulta GET /v1/payments/{id} e aplica a situação pelo PagamentoService (idempotente).
 * A chamada HTTP fica fora da transação; só a aplicação do status é transacional.
 */
@ApplicationScoped
public class NotificacaoPixService {

    private static final Logger LOG = Logger.getLogger(NotificacaoPixService.class);
    static final int MAX_POR_EXECUCAO = 50;
    /** Também reconcilia Pix vencidos há pouco (pagamento no último instante / cancelamento). */
    static final Duration JANELA_POS_EXPIRACAO = Duration.ofHours(1);

    @Inject
    PagamentoRepository pagamentoRepository;

    @Inject
    PagamentoService pagamentoService;

    @Inject
    GatewaysPix gateways;

    public enum Resultado {
        IGNORADA,
        SEM_MUDANCA,
        ATUALIZADO
    }

    /** Processa a notificação do pagamento {@code idExterno} (data.id). */
    public Resultado processarNotificacao(String idExterno) {
        if (idExterno == null || idExterno.isBlank()) {
            return Resultado.IGNORADA;
        }
        Pagamento pagamento = pagamentoRepository.findByGatewayETransacao(GatewayPix.MERCADOPAGO, idExterno.trim());
        if (pagamento == null) {
            // Id desconhecido (outro app, teste do painel): 200 rápido, sem chamar a API.
            return Resultado.IGNORADA;
        }
        return sincronizar(pagamento.getId(), idExterno.trim()) ? Resultado.ATUALIZADO : Resultado.SEM_MUDANCA;
    }

    /** Consulta os Pix do Mercado Pago ainda pendentes (cobre webhook perdido). */
    public int reconciliar(OffsetDateTime agora) {
        List<Long> ids = pagamentoRepository.idsPixPendentes(GatewayPix.MERCADOPAGO,
                agora.minus(JANELA_POS_EXPIRACAO), MAX_POR_EXECUCAO);
        int atualizados = 0;
        for (Long id : ids) {
            Pagamento pagamento = pagamentoRepository.findById(id);
            if (pagamento == null) {
                continue;
            }
            try {
                if (sincronizar(id, pagamento.getIdentificadorTransacao())) {
                    atualizados++;
                }
            } catch (GatewayPixException e) {
                LOG.warnf("Reconciliação Pix: pagamento %d não consultado (%s)", id, e.getMessage());
            }
        }
        return atualizados;
    }

    private boolean sincronizar(Long pagamentoId, String idExterno) {
        GatewayPix.ConsultaPix consulta = gateways.doPagamento(GatewayPix.MERCADOPAGO).consultar(idExterno);
        boolean mudou = pagamentoService.aplicarSituacaoGateway(pagamentoId, consulta);
        if (mudou) {
            LOG.infof("Pix %s (pagamento %d) atualizado para %s", idExterno, pagamentoId, consulta.status());
        }
        return mudou;
    }
}

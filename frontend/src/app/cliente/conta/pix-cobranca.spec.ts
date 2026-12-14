import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PagamentoResponse } from '../../models/checkout.model';
import { PixCobranca, formatarRestante } from './pix-cobranca';

function pagamento(extra: Partial<PagamentoResponse> = {}): PagamentoResponse {
  return {
    id: 1, pedidoId: 42, tipo: 'PIX', status: 'PENDENTE', identificadorTransacao: '123', valor: 350,
    dataConfirmacao: null, chavePix: null, bandeira: null, parcelas: null, nomeTitular: null,
    ultimosDigitos: null, banco: null, linhaDigitavel: null, dataVencimento: null, dataCadastro: null,
    gateway: 'MERCADOPAGO', valorCobrado: 350, pixCopiaCola: '00020126580014br.gov.bcb.pix-codigo',
    pixQrBase64: 'iVBORw0KGgo=', pixExpiraEm: new Date(Date.now() + 10 * 60_000).toISOString(), pixExpirado: false,
    ...extra,
  };
}

describe('PixCobranca', () => {
  let fixture: ComponentFixture<PixCobranca>;

  async function montar(pg: PagamentoResponse, total = 350): Promise<HTMLElement> {
    await TestBed.configureTestingModule({ imports: [PixCobranca] }).compileComponents();
    fixture = TestBed.createComponent(PixCobranca);
    fixture.componentRef.setInput('pagamento', pg);
    fixture.componentRef.setInput('total', total);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  afterEach(() => fixture?.destroy());

  it('mostra o QR Code com texto alternativo, o código selecionável e a contagem', async () => {
    const el = await montar(pagamento());
    const img = el.querySelector('img.qr') as HTMLImageElement;
    expect(img.src).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(img.alt).toContain('QR Code do Pix do pedido nº 42');
    expect(el.querySelector('code.codigo')?.textContent).toContain('br.gov.bcb.pix-codigo');
    expect(el.textContent).toContain('Este Pix vence em');
    expect(el.textContent).not.toContain('Ambiente de demonstração');
  });

  it('copia o código e anuncia em aria-live', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const el = await montar(pagamento());

    const botao = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Copiar código Pix'))!;
    botao.click();
    await Promise.resolve();
    await Promise.resolve();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith('00020126580014br.gov.bcb.pix-codigo');
    const live = el.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toContain('Código Pix copiado.');
  });

  it('Pix vencido mostra "Pix expirado" e "Gerar novo Pix"', async () => {
    const el = await montar(pagamento({ pixExpiraEm: new Date(Date.now() - 1000).toISOString() }));
    let pediu = false;
    fixture.componentInstance.gerarNovo.subscribe(() => (pediu = true));

    expect(el.textContent).toContain('Pix expirado');
    expect(el.querySelector('img.qr')).toBeNull();
    const botao = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Gerar novo Pix'))!;
    botao.click();
    expect(pediu).toBe(true);
  });

  it('respeita o pixExpirado vindo da API', async () => {
    const el = await montar(pagamento({ pixExpirado: true }));
    expect(el.textContent).toContain('Pix expirado');
  });

  it('avisa quando o valor cobrado é menor que o total (demonstração)', async () => {
    const el = await montar(pagamento({ valorCobrado: 1 }), 350);
    expect(el.textContent).toContain('Ambiente de demonstração: este Pix cobra');
    expect(el.textContent).toMatch(/R\$\s*1,00/);
  });

  it('formata o tempo restante', () => {
    expect(formatarRestante(29 * 60 + 5)).toBe('29:05');
    expect(formatarRestante(-3)).toBe('00:00');
    expect(formatarRestante(3700)).toBe('1:01:40');
  });
});

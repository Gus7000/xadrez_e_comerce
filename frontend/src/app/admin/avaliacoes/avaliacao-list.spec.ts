import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TIMEOUT_AXE, violacoesAxeEmCadaContraste } from '../../../testing/axe';
import { AvaliacaoAdmin } from '../../models/avaliacao.model';
import { AvaliacaoList } from './avaliacao-list';

// O axe é lento na primeira execução de cada worker (vale só para este arquivo).
vi.setConfig({ testTimeout: TIMEOUT_AXE });

const API = 'http://localhost:8080';
const URL = `${API}/admin/avaliacoes`;

const item = (id: number, over: Partial<AvaliacaoAdmin> = {}): AvaliacaoAdmin => ({
  id, nota: 2, comentario: 'Veio riscado.', autor: 'Ana S.', dataCadastro: '2026-12-01T10:00:00', dataAtualizacao: null,
  jogoId: 3, jogoNome: 'Clássico Gambito', usuarioNome: 'Ana Souza', usuarioEmail: 'ana@exemplo.com', ...over,
});
const pagina = (items: AvaliacaoAdmin[]) => ({ items, page: 0, pageSize: 10, totalItems: items.length, totalPages: 1 });

describe('Admin: moderação de avaliações', () => {
  let fixture: ComponentFixture<AvaliacaoList>;
  let http: HttpTestingController;
  let root: HTMLElement;

  async function atualizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AvaliacaoList],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AvaliacaoList);
    root = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne((r) => r.url === URL).flush(pagina([item(1), item(2, { nota: 5, comentario: null })]));
    http.expectOne((r) => r.url === `${API}/admin/jogo-xadrez`).flush({ items: [{ id: 3, nome: 'Clássico Gambito' }], page: 0, pageSize: 1000, totalItems: 1, totalPages: 1 });
    await atualizar();
  });

  afterEach(() => http.verify());

  it('lista conjunto, nota, comentário e cliente', async () => {
    const linhas = root.querySelectorAll('tr.mat-mdc-row');
    expect(linhas.length).toBe(2);
    expect(linhas[0].textContent).toContain('Clássico Gambito');
    expect(linhas[0].textContent).toContain('Veio riscado.');
    expect(linhas[0].textContent).toContain('ana@exemplo.com');
    expect(linhas[0].querySelector('[role="img"]')!.getAttribute('aria-label')).toBe('2 de 5 estrelas');
    expect(linhas[1].textContent).toContain('Sem comentário');
    expect(await violacoesAxeEmCadaContraste(root)).toEqual([]);
  });

  it('filtros por conjunto e nota voltam à primeira página e vão para o servidor', () => {
    fixture.componentInstance.pageIndex.set(2);
    fixture.componentInstance.filtrarJogo(3);
    let req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.get('jogoId')).toBe('3');
    expect(req.request.params.get('page')).toBe('0');
    expect(req.request.params.has('nota')).toBe(false);
    req.flush(pagina([item(1)]));

    fixture.componentInstance.filtrarNota(1);
    req = http.expectOne((r) => r.url === URL);
    expect(req.request.params.get('jogoId')).toBe('3');
    expect(req.request.params.get('nota')).toBe('1');
    req.flush(pagina([]));
  });

  it('remove com confirmação e recarrega a lista', async () => {
    const dialog = TestBed.inject(MatDialog);
    const abrir = vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as never);

    root.querySelector<HTMLButtonElement>('button[aria-label^="Remover avaliação de Ana Souza"]')!.click();
    expect(abrir).toHaveBeenCalled();
    expect((abrir.mock.calls[0][1] as { data: { mensagem: string } }).data.mensagem).toContain('a avaliação de Ana Souza para "Clássico Gambito"');

    const del = http.expectOne(`${URL}/1`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
    http.expectOne((r) => r.url === URL).flush(pagina([item(2)]));
    await atualizar();
    expect(root.querySelectorAll('tr.mat-mdc-row').length).toBe(1);
  });

  it('não remove quando o admin desiste', () => {
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({ afterClosed: () => of(false) } as never);
    root.querySelector<HTMLButtonElement>('button[aria-label^="Remover avaliação"]')!.click();
    http.expectNone(`${URL}/1`);
  });
});

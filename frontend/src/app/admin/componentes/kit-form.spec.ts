import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { KitForm, LINHAS_FIXAS, chaveEnum } from './kit-form';
import { Peca } from '../../models/peca';
import { KitPeca } from '../../models/admin.model';

const API = 'http://localhost:8080';
const MATERIAIS = [{ id: 1, nome: 'madeira' }, { id: 2, nome: 'vidro' }];
const TIPOS = ['Rei', 'Rainha', 'Torre', 'Bispo', 'Cavalo', 'Peao'];
const CORES = ['Preto', 'Branco'];

// Mesmo formato do PecaResponseDTO (tipo/cor = getNome() do enum). Vidro não tem Cavalo branco.
function catalogo(): Peca[] {
  const pecas: Peca[] = [];
  let id = 1;
  for (const tipo of TIPOS) {
    for (const cor of CORES) {
      for (const material of MATERIAIS) {
        if (!(material.id === 2 && tipo === 'Cavalo' && cor === 'Branco')) {
          pecas.push({ id: id, tipo, cor, material, diametroCm: 3.5, alturaCm: 5 } as Peca);
        }
        id++;
      }
    }
  }
  return pecas;
}

describe('KitForm', () => {
  let fixture: ComponentFixture<KitForm>;
  let component: KitForm;
  let http: HttpTestingController;

  async function criar(id?: string) {
    await TestBed.configureTestingModule({
      imports: [KitForm],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([{ path: '**', children: [] }])],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(KitForm);
    component = fixture.componentInstance;
    if (id) fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    http.expectOne((r) => r.url === `${API}/admin/peca`).flush({ items: catalogo() });
    http.expectOne((r) => r.url === `${API}/admin/material`).flush({ items: MATERIAIS });
    http.expectOne((r) => r.url === `${API}/admin/fabricante`).flush({ items: [{ id: 1, nome: 'Fab' }] });
    if (id) http.expectOne(`${API}/admin/kit-peca/${id}/imagens`).flush([]);
  }

  afterEach(() => http?.verify());

  it('normaliza tipo/cor vindos do backend', () => {
    expect(chaveEnum('Peao')).toBe('PEAO');
    expect(chaveEnum('Peão')).toBe('PEAO');
    expect(chaveEnum('Branco')).toBe('BRANCO');
  });

  it('começa com 12 linhas fixas e 32 peças', async () => {
    await criar();
    expect(component.itens.length).toBe(12);
    expect(LINHAS_FIXAS.map((l) => l.rotulo)).toContain('Torre branca');
    expect(component.totalPecas()).toBe(32);
    expect(component.itens.hasError('linhaSemPeca')).toBe(true);
  });

  it('aplica o material e marca a linha sem peça', async () => {
    await criar();
    component.form.patchValue({ fabricanteId: 1, custoProducao: 50 });
    component.materialCtrl.setValue(2);
    component.aplicarMaterial(2);
    fixture.detectChanges();

    const cavaloBranco = LINHAS_FIXAS.findIndex((l) => l.tipo === 'CAVALO' && l.cor === 'BRANCO');
    expect(component.itens.at(cavaloBranco).value.pecaId).toBeNull();
    expect(component.itens.getError('linhaSemPeca')).toBe(1);
    expect(component.form.invalid).toBe(true);
    const aviso = fixture.nativeElement.querySelector('.aviso-linha') as HTMLElement;
    expect(aviso.textContent).toContain('Não há Cavalo branco em vidro. Escolha outra peça ou cadastre.');
    expect(aviso.querySelector('a')?.getAttribute('href')).toBe('/admin/componentes/pecas/new');

    // Só peças de Cavalo branco (de qualquer material) na linha
    expect(component.opcoes(LINHAS_FIXAS[cavaloBranco]).every((p) => p.tipo === 'Cavalo' && p.cor === 'Branco')).toBe(true);

    // Troca manual para madeira e salva com o payload de sempre
    component.itens.at(cavaloBranco).controls.pecaId.setValue(component.opcoes(LINHAS_FIXAS[cavaloBranco])[0].id);
    expect(component.form.valid).toBe(true);
    component.salvar();
    const req = http.expectOne(`${API}/admin/kit-peca`);
    expect(req.request.method).toBe('POST');
    expect(Object.keys(req.request.body).sort()).toEqual(['custoProducao', 'fabricanteId', 'itens']);
    expect(req.request.body.itens.length).toBe(12);
    expect(req.request.body.itens.reduce((s: number, i: { quantidade: number }) => s + i.quantidade, 0)).toBe(32);
    req.flush({});
  });

  it('edição de kit incompleto encaixa os itens e deixa linhas vazias', async () => {
    await criar('1');
    const pecas = catalogo();
    const reiPreto = pecas.find((p) => p.tipo === 'Rei' && p.cor === 'Preto' && p.material.id === 1)!;
    const peaoPreto = pecas.find((p) => p.tipo === 'Peao' && p.cor === 'Preto' && p.material.id === 1)!;
    const kit: KitPeca = {
      id: 1, custoProducao: 80, fabricante: { id: 1, nome: 'Fab' } as KitPeca['fabricante'],
      itens: [{ id: 1, peca: reiPreto, quantidade: 1 }, { id: 2, peca: peaoPreto, quantidade: 8 }],
    };
    http.expectOne(`${API}/admin/kit-peca/1`).flush(kit);
    fixture.detectChanges();

    const idx = (tipo: string, cor: string) => LINHAS_FIXAS.findIndex((l) => l.tipo === tipo && l.cor === cor);
    expect(component.itens.length).toBe(12);
    expect(component.itens.at(idx('REI', 'PRETO')).value).toEqual({ pecaId: reiPreto.id, quantidade: 1 });
    expect(component.itens.at(idx('PEAO', 'PRETO')).value).toEqual({ pecaId: peaoPreto.id, quantidade: 8 });
    expect(component.itens.getError('linhaSemPeca')).toBe(10);
    expect(component.materialCtrl.value).toBe(1);
    expect(fixture.nativeElement.querySelectorAll('.aviso-linha').length).toBe(10);
  });
});

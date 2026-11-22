import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { Catalogo } from './catalogo';

describe('Catalogo', () => {
  let fixture: ComponentFixture<Catalogo>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Catalogo],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Catalogo);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('carrega conjuntos públicos e mostra fallback sem imagem', () => {
    http.expectOne('http://localhost:8080/cliente/jogo-xadrez').flush([
      {
        id: 1,
        nome: 'Clássico Gambito',
        preco: 499,
        descricao: 'Conjunto completo para partidas tradicionais.',
        kitPeca: { id: 1, itens: [], fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
        tabuleiro: { id: 1, tamanho: '45 cm', material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
        relogio: null,
        imagemPrincipalUrl: null,
        galeria: [],
      },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.card').length).toBe(1);
    expect(fixture.nativeElement.querySelector('.sem-imagem')).not.toBeNull();
  });

  it('filtra conjuntos pelo texto digitado', () => {
    http.expectOne('http://localhost:8080/cliente/jogo-xadrez').flush([
      {
        id: 1,
        nome: 'Clássico Gambito',
        preco: 499,
        descricao: 'Conjunto completo.',
        kitPeca: { id: 1, itens: [], fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
        tabuleiro: { id: 1, tamanho: '45 cm', material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
        relogio: null,
        imagemPrincipalUrl: null,
        galeria: [],
      },
      {
        id: 2,
        nome: 'Torneio Moderno',
        preco: 799,
        descricao: 'Conjunto competitivo.',
        kitPeca: { id: 2, itens: [], fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
        tabuleiro: { id: 2, tamanho: '50 cm', material: { id: 1, nome: 'Madeira' }, fabricante: { id: 1, nome: 'Gambito' }, imagens: null },
        relogio: null,
        imagemPrincipalUrl: null,
        galeria: [],
      },
    ]);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.busca.set('torneio');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('.card').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Torneio Moderno');
  });
});

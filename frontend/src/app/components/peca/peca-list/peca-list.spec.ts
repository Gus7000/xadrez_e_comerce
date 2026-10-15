import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { PecaList } from './peca-list';

describe('PecaList', () => {
  let component: PecaList;
  let fixture: ComponentFixture<PecaList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PecaList],
      // HttpClient e Router são dependências dos services/rotas usados pelo componente
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PecaList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

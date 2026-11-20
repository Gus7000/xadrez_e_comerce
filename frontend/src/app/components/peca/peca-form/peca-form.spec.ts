import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { PecaForm } from './peca-form';

describe('PecaForm', () => {
  let component: PecaForm;
  let fixture: ComponentFixture<PecaForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PecaForm],
      // HttpClient e Router são dependências dos services/rotas usados pelo componente
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(PecaForm);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

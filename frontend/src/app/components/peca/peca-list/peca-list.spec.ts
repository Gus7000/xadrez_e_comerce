import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PecaList } from './peca-list';

describe('PecaList', () => {
  let component: PecaList;
  let fixture: ComponentFixture<PecaList>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PecaList],
    }).compileComponents();

    fixture = TestBed.createComponent(PecaList);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

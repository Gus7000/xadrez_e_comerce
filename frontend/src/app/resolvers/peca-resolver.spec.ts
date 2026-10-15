import { TestBed } from '@angular/core/testing';
import { ResolveFn } from '@angular/router';
import { Peca } from '../models/peca';
import { pecaResolver } from './peca-resolver';

describe('pecaResolver', () => {
  const executeResolver: ResolveFn<Peca> = (...resolverParameters) =>
    TestBed.runInInjectionContext(() => pecaResolver(...resolverParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeResolver).toBeTruthy();
  });
});

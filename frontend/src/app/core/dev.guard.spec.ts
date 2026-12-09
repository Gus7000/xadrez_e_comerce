import { TestBed } from '@angular/core/testing';
import { isDevMode } from '@angular/core';
import { devGuard } from './dev.guard';

describe('devGuard', () => {
  it('libera a rota só quando o Angular está em modo de desenvolvimento', () => {
    const resultado = TestBed.runInInjectionContext(() => devGuard({} as never, [], {} as never));
    expect(resultado).toBe(isDevMode());
  });
});

import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn, RouterStateSnapshot } from '@angular/router';
import { Peca } from '../models/peca';
import { PecaService } from '../services/peca.service';

export const pecaResolver: ResolveFn<Peca> = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot
) => {
  return inject(PecaService).findById(route.paramMap.get('id')!);
};

import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { CarrinhoService } from '../../services/carrinho.service';

/** Checkout só com carrinho: vazio volta para /carrinho. O login vem antes, no clienteGuard. */
export const carrinhoComItensGuard: CanActivateFn = () =>
  inject(CarrinhoService).itens().length ? true : inject(Router).createUrlTree(['/carrinho']);

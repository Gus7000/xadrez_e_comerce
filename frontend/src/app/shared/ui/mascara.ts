import { DestroyRef, Directive, OnInit, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { formatarCpf } from '../../core/cpf';
import { formatarTelefone } from '../../core/telefone';

export type TipoMascara = 'cpf' | 'telefone';

/** A única função de máscara da loja: CPF 000.000.000-00 e telefone (00) 00000-0000. */
export function mascarar(tipo: TipoMascara, valor: unknown): string {
  return tipo === 'cpf' ? formatarCpf(valor) : formatarTelefone(valor);
}

/**
 * Máscara num campo de formulário reativo: `<input formControlName="cpf" gbMascara="cpf">`.
 * Formata o valor que chega da API (reset/patch) e cada tecla digitada, aceitando a entrada com
 * ou sem pontuação. Quem envia decide o formato (CPF vai só com dígitos: digitosCpf).
 */
@Directive({
  selector: 'input[gbMascara]',
  host: { '[attr.inputmode]': 'tipo() === "cpf" ? "numeric" : "tel"', '[attr.maxlength]': 'tipo() === "cpf" ? 14 : 15' },
})
export class Mascara implements OnInit {
  readonly tipo = input.required<TipoMascara>({ alias: 'gbMascara' });
  private readonly controle = inject(NgControl, { self: true });
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    const c = this.controle.control;
    if (!c) return;
    const aplicar = (valor: unknown) => {
      const formatado = mascarar(this.tipo(), valor);
      if (formatado !== (valor ?? '')) c.setValue(formatado, { emitEvent: false });
    };
    aplicar(c.value);
    const sub = c.valueChanges.subscribe(aplicar);
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }
}

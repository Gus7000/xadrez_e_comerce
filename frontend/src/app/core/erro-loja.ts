import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormGroup } from '@angular/forms';

/**
 * Erros da API na área do cliente (contrato em frontend/docs/CONTRATO-CHECKOUT.md):
 *  - 422: Bean Validation, com errors[{field, message}] (o field pode vir como "atualizarPerfil.dto.cpf");
 *  - 400 / 404 / 409: regra de negócio, texto em detail (alguns 400 antigos vêm como texto puro);
 *  - 5xx e 0: nunca mostramos "Erro interno (500)", sempre uma mensagem amigável.
 * O admin continua usando core/http-erro.ts.
 */
export interface ErroCampo { field?: string; message?: string }

export const MENSAGEM_INDISPONIVEL = 'Não foi possível concluir agora. Tente novamente em instantes.';

/** Último trecho do field ("atualizarPerfil.dto.cpf" → "cpf"; "items[0].quantidade" → "quantidade"). */
export function nomeDoCampo(field: string | undefined): string {
  return (field ?? '').split('.').at(-1)?.replace(/\[\d+\]/g, '') ?? '';
}

export function errosDeCampo(erro: HttpErrorResponse): ErroCampo[] {
  return erro.status === 422 && Array.isArray(erro.error?.errors) ? (erro.error.errors as ErroCampo[]) : [];
}

/** Texto do corpo: detail do ProblemDetails ou texto puro (ex.: "É necessário completar o cadastro..."). */
function textoDoCorpo(erro: HttpErrorResponse): string | null {
  if (typeof erro.error === 'string' && erro.error.trim() && !erro.error.trim().startsWith('<')) return erro.error.trim();
  const detail = erro.error?.detail;
  return typeof detail === 'string' && detail.trim() ? detail.trim() : null;
}

/**
 * Mensagem para mostrar ao cliente. `campos` lista os campos que a tela mostra embaixo do
 * próprio input: esses ficam fora da mensagem geral (para não repetir).
 */
export function mensagemLoja(erro: HttpErrorResponse, padrao: string, campos: string[] = []): string | null {
  if (erro.status === 0) return 'Sem conexão com a loja. Confira sua internet e tente de novo.';
  if (erro.status === 401) return 'Sua sessão expirou. Entre de novo para continuar.';
  if (erro.status === 403) return 'Sua conta não tem acesso a esta área.';
  if (erro.status >= 500) return padrao;
  if (erro.status === 422) {
    const soltos = errosDeCampo(erro).filter((e) => !campos.includes(nomeDoCampo(e.field)));
    if (soltos.length) return soltos[0].message ?? textoDoCorpo(erro) ?? padrao;
    // Todos os erros já estão embaixo dos campos.
    return errosDeCampo(erro).length ? null : textoDoCorpo(erro) ?? padrao;
  }
  return textoDoCorpo(erro) ?? padrao;
}

/** Leva os errors[] do 422 (e, se pedido, o detail de um status) para o campo certo do form. */
export function errosNoForm(form: FormGroup, erro: HttpErrorResponse, extra: Record<number, string> = {}): string[] {
  const aplicados: string[] = [];
  const aplicar = (nome: string, mensagem: string) => {
    const controle: AbstractControl | null = form.get(nome);
    if (!controle) return;
    controle.setErrors({ ...(controle.errors ?? {}), apiError: mensagem });
    controle.markAsTouched();
    aplicados.push(nome);
  };
  for (const e of errosDeCampo(erro)) {
    if (e.message) aplicar(nomeDoCampo(e.field), e.message);
  }
  const campoDoStatus = extra[erro.status];
  const texto = textoDoCorpo(erro);
  if (campoDoStatus && texto) aplicar(campoDoStatus, texto);
  return aplicados;
}

import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';
import { API_URL } from './api';

// Mensagem amigável para qualquer erro HTTP da API (padrão RFC 7807 do backend: detail + errors[]).
export function mensagemErro(erro: HttpErrorResponse, padrao: string): string {
  if (erro.status === 0) {
    return `Não foi possível conectar ao backend (${API_URL}). O Quarkus está rodando?`;
  }
  if (erro.status === 401) {
    return 'Não autenticado (401). Entre novamente pelo Keycloak.';
  }
  if (erro.status === 403) {
    return 'Acesso negado (403). O token não tem a role ADMIN.';
  }
  if (erro.status === 500) {
    return erro.error?.detail ?? 'Erro interno (500). Pode ser um registro vinculado a outro.';
  }
  // 422 (Bean Validation) e 400 antigos: primeiro erro de campo; texto puro também vale.
  if (typeof erro.error === 'string' && erro.error.trim() && !erro.error.trim().startsWith('<')) {
    return erro.error.trim();
  }
  if (Array.isArray(erro.error?.errors) && erro.error.errors.length > 0) {
    return erro.error.errors[0]?.message ?? erro.error?.detail ?? padrao;
  }
  return erro.error?.detail ?? padrao;
}

// Leva os erros de validação do backend (400/422) para os campos do formulário,
// no mesmo padrão "apiError" já usado em fabricante-form e peca-form.
export function aplicarErrosNoForm(form: FormGroup, erro: HttpErrorResponse): void {
  if ((erro.status !== 400 && erro.status !== 422) || !Array.isArray(erro.error?.errors)) {
    return;
  }
  for (const fieldError of erro.error.errors as { field?: string; message?: string }[]) {
    const nome = fieldError.field?.split('.').at(-1)?.replace(/\[\d+\]/g, '') ?? '';
    const control = form.get(nome);
    if (control && fieldError.message) {
      control.setErrors({ apiError: fieldError.message });
      control.markAsTouched();
    }
  }
}

export function semAcesso(erro: HttpErrorResponse): boolean {
  return erro.status === 401 || erro.status === 403;
}

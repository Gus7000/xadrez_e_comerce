import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Observable, firstValueFrom, from, switchMap } from 'rxjs';
// Só tipos: o diálogo (e o ngx-image-cropper) é carregado sob demanda, fora do bundle inicial.
import type { RecorteDialogData, RecorteDialogResultado, RecorteImagemDialog } from './recorte-imagem-dialog';
import { ContextoRecorte, recortarCentralizado } from './recorte-imagem';

export interface OpcoesRecorte {
  /** 'loja' abre o diálogo com o tema escuro da área do cliente. */
  tema?: 'admin' | 'loja';
  posicao?: number;
  total?: number;
}

export interface ResultadoFila {
  arquivos: File[];
  /** Arquivos que não puderam ser recortados automaticamente (imagem corrompida, por exemplo). */
  falhas: number;
}

/** Abre o diálogo de recorte. Quem chama já validou tipo e tamanho (problemaImagem). */
@Injectable({ providedIn: 'root' })
export class RecorteImagemService {
  private readonly dialog = inject(MatDialog);

  abrir(arquivo: File, contexto: ContextoRecorte, opcoes: OpcoesRecorte = {}): Observable<RecorteDialogResultado | undefined> {
    return from(import('./recorte-imagem-dialog')).pipe(switchMap(({ RecorteImagemDialog: componente }) =>
      this.abrirComponente(componente, arquivo, contexto, opcoes)));
  }

  private abrirComponente(
    componente: typeof RecorteImagemDialog, arquivo: File, contexto: ContextoRecorte, opcoes: OpcoesRecorte,
  ): Observable<RecorteDialogResultado | undefined> {
    return this.dialog.open<RecorteImagemDialog, RecorteDialogData, RecorteDialogResultado>(componente, {
      data: { arquivo, contexto, tema: opcoes.tema, posicao: opcoes.posicao, total: opcoes.total },
      width: '920px',
      maxWidth: '96vw',
      maxHeight: '96vh',
      autoFocus: 'first-heading', // o leitor de tela começa pelo título
      restoreFocus: true, // o foco volta para o botão que abriu
      ariaLabelledBy: 'titulo-recorte',
      panelClass: opcoes.tema === 'loja' ? ['gb-loja', 'gb-recorte-painel'] : 'gb-recorte-painel',
    }).afterClosed();
  }

  /**
   * Galeria: abre o diálogo um arquivo por vez. "Cancelar" pula aquele arquivo; "Aplicar 1:1
   * centralizado nas restantes" recorta as próximas sem abrir o diálogo.
   */
  async recortarFila(arquivos: File[], opcoes: OpcoesRecorte = {}): Promise<ResultadoFila> {
    const prontos: File[] = [];
    let falhas = 0;
    for (let i = 0; i < arquivos.length; i++) {
      const resultado = await firstValueFrom(
        this.abrir(arquivos[i], 'galeria', { ...opcoes, posicao: i + 1, total: arquivos.length }),
        { defaultValue: undefined },
      );
      if (resultado) prontos.push(resultado.arquivo);
      if (resultado?.aplicarNasRestantes) {
        for (const resto of arquivos.slice(i + 1)) {
          try {
            prontos.push(await recortarCentralizado(resto, 1));
          } catch {
            falhas++;
          }
        }
        break;
      }
    }
    return { arquivos: prontos, falhas };
  }
}

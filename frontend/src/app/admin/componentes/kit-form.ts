import { Component, OnInit, ViewChild, computed, inject, input, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { startWith, switchMap } from 'rxjs';
import { Fabricante } from '../../models/fabricante.model';
import { MaterialAdmin, ItemKit } from '../../models/admin.model';
import { Peca } from '../../models/peca';
import { FabricanteService } from '../../services/fabricante.service';
import { KitPecaService } from '../../services/kit-peca.service';
import { MaterialAdminService } from '../../services/material-admin.service';
import { PecaService } from '../../services/peca.service';
import { PAGE_SIZE_TODOS } from '../../core/paginacao';
import { aplicarErrosNoForm, mensagemErro } from '../../core/http-erro';
import { GaleriaImagens } from '../shared/galeria-imagens';

// ---------- Jogo completo de xadrez: 12 linhas fixas (tipo × cor) ----------
type Tipo = 'REI' | 'RAINHA' | 'TORRE' | 'BISPO' | 'CAVALO' | 'PEAO';
type Cor = 'BRANCO' | 'PRETO';

const QTD_OFICIAL: Record<Tipo, number> = { REI: 1, RAINHA: 1, TORRE: 2, BISPO: 2, CAVALO: 2, PEAO: 8 };
const NOME_TIPO: Record<Tipo, string> = { REI: 'Rei', RAINHA: 'Rainha', TORRE: 'Torre', BISPO: 'Bispo', CAVALO: 'Cavalo', PEAO: 'Peão' };
const FEMININO: ReadonlySet<Tipo> = new Set<Tipo>(['RAINHA', 'TORRE']);
const CORES: Cor[] = ['BRANCO', 'PRETO'];
const TIPOS = Object.keys(QTD_OFICIAL) as Tipo[];

export interface LinhaKit {
  tipo: Tipo | null;
  cor: Cor | null;
  rotulo: string; // "Rei branco", "Torre preta"
  extra: boolean; // item do kit salvo que não coube nas 12 linhas (ex.: duas peças diferentes para o mesmo tipo/cor)
}

// Tipo e cor chegam do backend como TipoPeca.getNome()/CorPeca.getNome() ("Rei", "Peao", "Branco"...).
// Normaliza para a chave do enum (sem acento, maiúscula) para não depender da grafia exata.
export function chaveEnum(valor: string | null | undefined): string {
  return (valor ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
}

function rotuloLinha(tipo: Tipo, cor: Cor): string {
  const feminino = FEMININO.has(tipo);
  const corTexto = cor === 'BRANCO' ? (feminino ? 'branca' : 'branco') : feminino ? 'preta' : 'preto';
  return `${NOME_TIPO[tipo]} ${corTexto}`;
}

export const LINHAS_FIXAS: LinhaKit[] = CORES.flatMap((cor) =>
  TIPOS.map((tipo) => ({ tipo, cor, rotulo: rotuloLinha(tipo, cor), extra: false }))
);

// A mesma peça não pode aparecer duas vezes no kit (use a quantidade).
function semPecaRepetida(control: AbstractControl): ValidationErrors | null {
  const ids = (control.value as { pecaId: number | null }[]).map((i) => i.pecaId).filter((id) => id != null);
  return new Set(ids).size === ids.length ? null : { repetida: true };
}

// Todas as linhas precisam de peça: o kit é um jogo completo.
function semLinhaVazia(control: AbstractControl): ValidationErrors | null {
  const vazias = (control.value as { pecaId: number | null }[]).filter((i) => i.pecaId == null).length;
  return vazias ? { linhaSemPeca: vazias } : null;
}

type ItemForm = FormGroup<{ pecaId: FormControl<number | null>; quantidade: FormControl<number | null> }>;

// Kit de peças = jogo completo: 12 linhas fixas (6 tipos × 2 cores) com as quantidades oficiais (32 peças).
@Component({
  selector: 'app-kit-form',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule, MatIconModule, GaleriaImagens],
  template: `
    <form class="gb-card gb-card-pad gb-card-accent formulario" [formGroup]="form" (ngSubmit)="salvar()">
      <h2 class="gb-card-title">{{ id() ? 'Editar kit de peças' : 'Novo kit de peças' }}</h2>
      <div class="gb-form-grid">
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Fabricante</mat-label>
          <mat-select formControlName="fabricanteId">
            @for (f of fabricantes(); track f.id) { <mat-option [value]="f.id">{{ f.nome }}</mat-option> }
          </mat-select>
          @if (form.controls.fabricanteId.hasError('required')) { <mat-error>O fabricante é obrigatório.</mat-error> }
        </mat-form-field>
        <mat-form-field appearance="outline" class="gb-col-6">
          <mat-label>Custo de produção</mat-label>
          <span matTextPrefix>R$&nbsp;</span>
          <input matInput type="number" formControlName="custoProducao" min="0.01" step="0.01">
          @if (form.controls.custoProducao.hasError('required')) { <mat-error>O custo é obrigatório.</mat-error> }
          @if (form.controls.custoProducao.hasError('min')) { <mat-error>O custo deve ser maior que zero.</mat-error> }
          @if (form.controls.custoProducao.hasError('apiError')) { <mat-error>{{ form.controls.custoProducao.getError('apiError') }}</mat-error> }
        </mat-form-field>
      </div>

      <div class="cab-itens">
        <span class="gb-caps">Peças do kit · {{ totalPecas() }} no total</span>
        <mat-form-field appearance="outline" class="material" subscriptSizing="dynamic">
          <mat-label>Material do jogo</mat-label>
          <mat-select [formControl]="materialCtrl" (selectionChange)="aplicarMaterial($event.value)">
            @for (m of materiais(); track m.id) { <mat-option [value]="m.id">{{ m.nome }}</mat-option> }
          </mat-select>
        </mat-form-field>
      </div>

      <div formArrayName="itens" class="itens">
        @for (item of itens.controls; track item; let i = $index) {
          @let linha = linhas()[i];
          @let faltando = item.controls.pecaId.invalid && item.controls.pecaId.touched;
          <div class="item" [class.faltando]="faltando" [formGroupName]="i">
            <span class="rotulo gb-serif">{{ linha.rotulo }}@if (linha.extra) { <small> · extra</small> }</span>
            <mat-form-field appearance="outline" class="peca">
              <mat-label>Peça</mat-label>
              <mat-select formControlName="pecaId">
                @for (p of opcoes(linha); track p.id) { <mat-option [value]="p.id">{{ rotuloPeca(p) }}</mat-option> }
              </mat-select>
              @if (item.controls.pecaId.hasError('required')) { <mat-error>Selecione a peça.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline" class="qtd">
              <mat-label>Qtd.</mat-label>
              <input matInput type="number" formControlName="quantidade" min="1" step="1">
              @if (item.controls.quantidade.hasError('required')) { <mat-error>Informe a quantidade.</mat-error> }
              @if (item.controls.quantidade.hasError('min')) { <mat-error>Mínimo 1.</mat-error> }
            </mat-form-field>
            @if (linha.extra) {
              <button mat-icon-button type="button" class="gb-btn-danger" aria-label="Remover peça extra" (click)="removerExtra(i)"><mat-icon>close</mat-icon></button>
            }
            @if (faltando) {
              <p class="aviso-linha" role="alert">
                {{ avisoLinha(linha) }}
                <a routerLink="/admin/componentes/pecas/new">Cadastrar peça</a>
              </p>
            }
          </div>
        }
      </div>
      @if (itens.hasError('linhaSemPeca') && itens.touched) {
        <p class="erro" role="alert">Faltam peças em {{ itens.getError('linhaSemPeca') }} linha(s). O kit precisa ser um jogo completo.</p>
      }
      @if (itens.hasError('repetida')) { <p class="erro" role="alert">A mesma peça foi adicionada duas vezes; ajuste a quantidade.</p> }

      <app-galeria-imagens #galeria dono="kit-peca"
        [donoId]="criadoId() ?? (id() ? +id()! : null)"
        titulo="Imagens do kit" />
      <div class="gb-actions-bar">
        <a mat-button routerLink="/admin/componentes/kits">Cancelar</a>
        <button mat-flat-button type="submit" [disabled]="salvando()"><mat-icon>save</mat-icon> Salvar kit</button>
      </div>
    </form>
  `,
  styles: `
    .formulario { max-width: 880px; }
    .cab-itens { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; margin: 8px 0 12px; }
    .material { width: 260px; max-width: 100%; }
    .item { display: flex; flex-wrap: wrap; gap: 0 12px; align-items: flex-start; padding: 4px 8px 0; border-left: 3px solid transparent; border-radius: 2px; }
    .item.faltando { border-left-color: var(--gb-danger); background: color-mix(in srgb, var(--gb-danger) 6%, transparent); }
    .rotulo { width: 130px; padding-top: 16px; }
    .rotulo small { color: var(--gb-danger); }
    .peca { flex: 1; min-width: 200px; }
    .qtd { width: 110px; }
    .aviso-linha { flex-basis: 100%; color: var(--gb-danger); font-size: .8125rem; margin: 0 0 10px; }
    .aviso-linha a { color: inherit; font-weight: 600; }
    .erro { color: var(--gb-danger); font-size: .8125rem; margin: 0 0 8px; }
  `,
})
export class KitForm implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(KitPecaService);
  private readonly pecaService = inject(PecaService);
  private readonly materialService = inject(MaterialAdminService);
  private readonly fabricanteService = inject(FabricanteService);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  readonly id = input<string>();
  readonly pecas = signal<Peca[]>([]);
  readonly materiais = signal<MaterialAdmin[]>([]);
  readonly fabricantes = signal<Fabricante[]>([]);
  readonly criadoId = signal<number | null>(null);
  readonly salvando = signal(false);
  @ViewChild(GaleriaImagens) private galeria?: GaleriaImagens;
  // Metadados de cada linha do FormArray (mesmo índice)
  readonly linhas = signal<LinhaKit[]>([...LINHAS_FIXAS]);

  // Só ajuda a preencher as linhas; não vai no payload
  readonly materialCtrl = new FormControl<number | null>(null);

  readonly form = this.fb.group({
    fabricanteId: [null as number | null, Validators.required],
    custoProducao: [null as number | null, [Validators.required, Validators.min(0.01)]],
    itens: this.fb.array<ItemForm>(LINHAS_FIXAS.map((l) => this.novoItem(null, QTD_OFICIAL[l.tipo!])), [semLinhaVazia, semPecaRepetida]),
  });

  private readonly valorItens = toSignal(this.itens.valueChanges.pipe(startWith(this.itens.value)), {
    initialValue: [] as { quantidade?: number | null }[],
  });
  readonly totalPecas = computed(() => this.valorItens().reduce((s, i) => s + (Number(i.quantidade) || 0), 0));

  // Peças agrupadas por "TIPO|COR", ordenadas por id (a primeira é a escolhida ao aplicar o material)
  private readonly pecasPorLinha = computed(() => {
    const mapa = new Map<string, Peca[]>();
    for (const p of [...this.pecas()].sort((a, b) => a.id - b.id)) {
      const chave = `${chaveEnum(p.tipo)}|${chaveEnum(p.cor)}`;
      mapa.set(chave, [...(mapa.get(chave) ?? []), p]);
    }
    return mapa;
  });

  get itens(): FormArray<ItemForm> {
    return this.form.controls.itens;
  }

  ngOnInit(): void {
    this.pecaService.findAll(0, PAGE_SIZE_TODOS).subscribe({ next: (r) => this.pecas.set(r.items), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar peças.')) });
    this.materialService.findTodos().subscribe({ next: (m) => this.materiais.set(m), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar materiais.')) });
    this.fabricanteService.findTodos().subscribe({ next: (f) => this.fabricantes.set(f), error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Erro ao carregar fabricantes.')) });

    const id = this.id();
    if (!id) {
      return;
    }
    this.service.findById(id).subscribe({
      next: (k) => {
        this.form.patchValue({ fabricanteId: k.fabricante?.id, custoProducao: k.custoProducao });
        this.encaixarItens(k.itens ?? []);
      },
      error: (e: HttpErrorResponse) => this.aviso(mensagemErro(e, 'Kit não encontrado.')),
    });
  }

  novoItem(pecaId: number | null = null, quantidade: number | null = 1): ItemForm {
    return this.fb.group({
      pecaId: [pecaId, Validators.required],
      quantidade: [quantidade, [Validators.required, Validators.min(1)]],
    });
  }

  // Edição: cada item vai para a linha do seu tipo/cor. Nada se perde: a mesma peça repetida soma
  // na quantidade; outra peça para uma linha já ocupada (ou tipo/cor desconhecido) vira linha extra.
  encaixarItens(itens: ItemKit[]): void {
    const linhas = [...LINHAS_FIXAS];
    const ocupadas = new Set<number>();
    for (const item of itens) {
      const idx = linhas.findIndex((l) => !l.extra && l.tipo === chaveEnum(item.peca?.tipo) && l.cor === chaveEnum(item.peca?.cor));
      const control = idx >= 0 ? this.itens.at(idx) : null;
      if (control && !ocupadas.has(idx)) {
        control.setValue({ pecaId: item.peca.id, quantidade: item.quantidade });
        ocupadas.add(idx);
      } else if (control && control.value.pecaId === item.peca.id) {
        control.controls.quantidade.setValue((control.value.quantidade ?? 0) + item.quantidade);
      } else {
        const fixa = idx >= 0 ? linhas[idx] : null;
        linhas.push({
          tipo: fixa?.tipo ?? null,
          cor: fixa?.cor ?? null,
          rotulo: fixa?.rotulo ?? `${item.peca?.tipo ?? 'Peça'} ${(item.peca?.cor ?? '').toLowerCase()}`.trim(),
          extra: true,
        });
        this.itens.push(this.novoItem(item.peca.id, item.quantidade));
      }
    }
    this.linhas.set(linhas);

    // Linhas sem item ficam vazias e já aparecem em vermelho
    LINHAS_FIXAS.forEach((_, i) => {
      if (!ocupadas.has(i)) this.itens.at(i).controls.pecaId.markAsTouched();
    });
    this.itens.markAsTouched();

    // Se todas as peças são do mesmo material, mostra-o no select (sem reaplicar)
    const materiaisUsados = new Set(itens.map((i) => i.peca?.material?.id).filter((m) => m != null));
    this.materialCtrl.setValue(materiaisUsados.size === 1 ? [...materiaisUsados][0] : null, { emitEvent: false });
  }

  // Cada linha fixa recebe a primeira peça (por id) do material com o mesmo tipo e cor; sem peça → linha vazia
  aplicarMaterial(materialId: number | null): void {
    LINHAS_FIXAS.forEach((linha, i) => {
      const peca = this.opcoes(linha).find((p) => p.material?.id === materialId) ?? null;
      const ctrl = this.itens.at(i).controls.pecaId;
      ctrl.setValue(peca?.id ?? null);
      ctrl.markAsTouched();
    });
    this.itens.markAsTouched();
  }

  opcoes(linha: LinhaKit): Peca[] {
    return linha.tipo && linha.cor ? this.pecasPorLinha().get(`${linha.tipo}|${linha.cor}`) ?? [] : this.pecas();
  }

  avisoLinha(linha: LinhaKit): string {
    const material = this.materiais().find((m) => m.id === this.materialCtrl.value);
    if (material && !this.opcoes(linha).some((p) => p.material?.id === material.id)) {
      return `Não há ${linha.rotulo} em ${material.nome}. Escolha outra peça ou cadastre.`;
    }
    return `Falta ${linha.rotulo} neste kit. Escolha uma peça ou cadastre.`;
  }

  removerExtra(i: number): void {
    if (!this.linhas()[i]?.extra) return;
    this.itens.removeAt(i);
    this.linhas.update((l) => l.filter((_, idx) => idx !== i));
  }

  rotuloPeca(p: Peca): string {
    return `${p.tipo} ${p.cor} · ${p.material?.nome} · ${p.alturaCm} cm`;
  }

  salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const dto = {
      fabricanteId: Number(v.fabricanteId),
      custoProducao: Number(v.custoProducao),
      itens: v.itens.map((i) => ({ pecaId: Number(i.pecaId), quantidade: Number(i.quantidade) })),
    };
    const id = this.id();
    const donoId = this.criadoId() ?? (id ? Number(id) : null);
    const salvar$ = donoId
      ? this.service.update(donoId, dto).pipe(switchMap(() => this.galeria!.commit(donoId)))
      : this.service.create(dto).pipe(switchMap((criado) => {
          this.criadoId.set(criado.id);
          return this.galeria!.commit(criado.id);
        }));
    this.salvando.set(true);
    salvar$.subscribe({
      next: () => {
        this.salvando.set(false);
        this.aviso('Kit salvo com sucesso.');
        this.router.navigateByUrl('/admin/componentes/kits');
      },
      error: (e: HttpErrorResponse) => {
        this.salvando.set(false);
        aplicarErrosNoForm(this.form, e);
        this.aviso(mensagemErro(e, 'Erro ao salvar o kit.'));
      },
    });
  }

  private aviso(msg: string): void {
    this.snackBar.open(msg, 'Fechar', { duration: 3500, verticalPosition: 'top' });
  }
}

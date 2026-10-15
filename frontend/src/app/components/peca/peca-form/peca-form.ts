import { ChangeDetectorRef, Component, OnInit, signal } from '@angular/core';
import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CORES_PECA, CorPeca } from '../../../models/cor-peca.model';
import { Material } from '../../../models/material.model';
import { Peca } from '../../../models/peca';
import { PecaRequest } from '../../../models/peca-request.model';
import { TipoPeca } from '../../../models/tipo-peca.model';
import { MaterialService } from '../../../services/material.service';
import { PecaService } from '../../../services/peca.service';
import { TipoPecaService } from '../../../services/tipo-peca.service';

@Component({
  selector: 'app-peca-form',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatButtonModule,
    MatIconModule],
  styleUrl: './peca-form.css',
  templateUrl: './peca-form.html',
})
export class PecaForm implements OnInit {

  formGroup: FormGroup;
  cores: CorPeca[] = CORES_PECA;
  // signals: a aplicação é zoneless, então as listas precisam notificar o template
  tipos = signal<TipoPeca[]>([]);
  materiais = signal<Material[]>([]);

  constructor(private formBuilder: FormBuilder,
              private pecaService: PecaService,
              private materialService: MaterialService,
              private tipoPecaService: TipoPecaService,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private location: Location,
              private snackBar: MatSnackBar,
              private changeDetector: ChangeDetectorRef) {

    this.formGroup = this.formBuilder.group({
      id: [null],
      corId: [null, Validators.required],
      tipoId: [null, Validators.required],
      materialId: [null, Validators.required],
      diametroCm: [null, [Validators.required, Validators.min(0.01)]],
      alturaCm: [null, [Validators.required, Validators.min(0.01)]]
    });
  }

  ngOnInit(): void {
    this.materialService.findAll().subscribe({
      next: (materiais) => {
        this.materiais.set(materiais);

        const peca: Peca = this.activatedRoute.snapshot.data['peca'];
        if (peca) {
          this.formGroup.patchValue({
            id: peca.id,
            corId: this.getCorIdByNome(peca.cor),
            tipoId: this.getTipoIdByNome(peca.tipo),
            materialId: peca.material?.id ?? null,
            diametroCm: peca.diametroCm,
            alturaCm: peca.alturaCm
          });
        }
      },
      error: () => this.exibirMensagem('Erro ao carregar os materiais.')
    });

    this.tipoPecaService.findAll().subscribe({
      next: (tipos) => {
        this.tipos.set(tipos);

        const peca: Peca = this.activatedRoute.snapshot.data['peca'];
        if (peca) {
          this.formGroup.patchValue({
            id: peca.id,
            corId: this.getCorIdByNome(peca.cor),
            tipoId: this.getTipoIdByNome(peca.tipo),
            materialId: peca.material?.id ?? null,
            diametroCm: peca.diametroCm,
            alturaCm: peca.alturaCm
          });
        }
      },
      error: () => this.exibirMensagem('Erro ao carregar os tipos de peça.')
    });
  }

  salvar(): void {
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      this.exibirMensagem('Verifique os campos do formulário.');
      return;
    }

    const valores = this.formGroup.value;
    const pecaRequest: PecaRequest = {
      corId: Number(valores.corId),
      tipoId: Number(valores.tipoId),
      materialId: Number(valores.materialId),
      diametroCm: Number(valores.diametroCm),
      alturaCm: Number(valores.alturaCm)
    };

    if (valores.id == null) {
      this.pecaService.create(pecaRequest).subscribe({
        next: () => {
          this.exibirMensagem('Peça cadastrada com sucesso.');
          this.router.navigateByUrl('/admin/componentes/pecas');
        },
        error: (erro: HttpErrorResponse) => this.tratarErro(erro, 'Erro ao cadastrar a peça.')
      });
      return;
    }

    const pecaAtualizada: Peca = {
      id: valores.id,
      cor: this.getCorNomeById(Number(valores.corId)),
      tipo: this.getTipoNomeById(Number(valores.tipoId)),
      material: this.materiais().find((m) => m.id === Number(valores.materialId)) ?? { id: Number(valores.materialId), nome: '' },
      diametroCm: Number(valores.diametroCm),
      alturaCm: Number(valores.alturaCm)
    };

    this.pecaService.update(pecaAtualizada).subscribe({
      next: () => {
        this.exibirMensagem('Peça atualizada com sucesso.');
        this.router.navigateByUrl('/admin/componentes/pecas');
      },
      error: (erro: HttpErrorResponse) => this.tratarErro(erro, 'Erro ao atualizar a peça.')
    });
  }

  private getCorIdByNome(nome?: string): number | null {
    if (!nome) {
      return null;
    }

    return this.cores.find((cor) => cor.nome.toLowerCase() === nome.trim().toLowerCase())?.id ?? null;
  }

  private getTipoIdByNome(nome?: string): number | null {
    if (!nome) {
      return null;
    }

    return this.tipos().find((tipo) => tipo.nome.toLowerCase() === nome.trim().toLowerCase())?.id ?? null;
  }

  private getCorNomeById(id: number): string {
    return this.cores.find((cor) => cor.id === id)?.nome ?? '';
  }

  private getTipoNomeById(id: number): string {
    return this.tipos().find((tipo) => tipo.id === id)?.nome ?? '';
  }

  voltar(): void {
    this.location.back();
  }

  private aplicarPecaNoFormulario(peca: Peca): void {
    this.formGroup.patchValue({
      id: peca.id,
      corId: this.getCorId(peca.cor),
      tipoId: this.getTipoId(peca.tipo),
      materialId: peca.material?.id ?? null,
      diametroCm: peca.diametroCm,
      alturaCm: peca.alturaCm
    });
  }

  private getCorId(nome: string): number {
    const mapa: Record<string, number> = {
      preto: 1,
      branco: 2
    };
    return mapa[nome.trim().toLowerCase()] ?? 0;
  }

  private getTipoId(nome: string): number {
    const mapa: Record<string, number> = {
      rei: 1,
      rainha: 2,
      torre: 3,
      bispo: 4,
      cavalo: 5,
      peao: 6
    };
    return mapa[nome.trim().toLowerCase()] ?? 0;
  }

  private getNomeCor(id: number): string {
    return CORES_PECA.find((cor) => cor.id === id)?.nome ?? 'Preto';
  }

  private getNomeTipo(id: number): string {
    return this.tipos().find((tipo) => tipo.id === id)?.nome ?? 'Peao';
  }

  tratarErro(erro: HttpErrorResponse, mensagemPadrao: string): void {
    console.log(mensagemPadrao, erro);

    if ((erro.status === 422 || erro.status === 400) && Array.isArray(erro.error?.errors)) {
      const mensagens: string[] = [];

      erro.error.errors.forEach((fieldError: { field?: string, message?: string }) => {
        const nomeCampo = fieldError.field?.split('.').at(-1) ?? '';
        const control = this.formGroup.get(nomeCampo);

        if (control && fieldError.message) {
          control.setErrors({ apiError: fieldError.message });
          control.markAsTouched();
        }

        if (fieldError.message) {
          mensagens.push(fieldError.message);
        }
      });

      this.changeDetector.markForCheck();
      this.exibirMensagem(mensagens[0] ?? erro.error?.detail ?? mensagemPadrao);
      return;
    }

    this.exibirMensagem(erro.error?.detail ?? mensagemPadrao);
  }

  exibirMensagem(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

}

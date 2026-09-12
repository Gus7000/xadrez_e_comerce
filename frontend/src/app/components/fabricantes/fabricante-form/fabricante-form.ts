import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors,
  Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Fabricante } from '../../../models/fabricante.model';
import { FabricanteService } from '../../../services/fabricante.service';

@Component({
  selector: 'app-fabricante-form',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatCardModule, MatToolbarModule, MatIconModule],
  templateUrl: './fabricante-form.html',
  styleUrl: './fabricante-form.css',
})
export class FabricanteForm implements OnInit {

  formGroup: FormGroup;

  constructor(private formBuilder: FormBuilder,
              private fabricanteService: FabricanteService,
              private router: Router,
              private activatedRoute: ActivatedRoute,
              private location: Location,
              private snackBar: MatSnackBar,
              private changeDetector: ChangeDetectorRef) {

    this.formGroup = this.formBuilder.group({
      id: [null],
      nome: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
      cnpj: ['', [Validators.required, cnpjValidator]],
      telefone: ['', [Validators.required, Validators.pattern(/^\(\d{2}\)\s\d{4,5}-\d{4}$/)]]
    });
  }

  ngOnInit(): void {
    const fabricante: Fabricante = this.activatedRoute.snapshot.data['fabricante'];
    if (fabricante) {
      this.formGroup.patchValue(fabricante);
    }
  }

  salvar(): void {
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      this.exibirMensagem('Verifique os campos do formulário.');
      return;
    }

    const fabricante: Fabricante = this.formGroup.value;

    if (fabricante.id == null) {
      this.fabricanteService.create(fabricante).subscribe({
        next: () => {
          this.exibirMensagem('Fabricante cadastrado com sucesso.');
          this.router.navigateByUrl('/fabricantes');
        },
        error: (erro: HttpErrorResponse) => this.tratarErro(erro, 'Erro ao cadastrar o fabricante.')
      });
    } else {
      this.fabricanteService.update(fabricante).subscribe({
        next: () => {
          this.exibirMensagem('Fabricante atualizado com sucesso.');
          this.router.navigateByUrl('/fabricantes');
        },
        error: (erro: HttpErrorResponse) => this.tratarErro(erro, 'Erro ao atualizar o fabricante.')
      });
    }
  }

  excluir(): void {
    const fabricante: Fabricante = this.formGroup.value;
    if (fabricante.id == null) {
      return;
    }

    this.fabricanteService.delete(fabricante).subscribe({
      next: () => {
        this.exibirMensagem('Fabricante excluído com sucesso.');
        this.router.navigateByUrl('/fabricantes');
      },
      error: (erro: HttpErrorResponse) => this.tratarErro(erro, 'Erro ao excluir o fabricante.')
    });
  }

  voltar(): void {
    this.location.back();
  }

  aplicarMascaraCnpj(event: Event): void {
    const digitos = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 14);
    let valor = digitos;
    if (digitos.length > 12) {
      valor = `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8, 12)}-${digitos.slice(12)}`;
    } else if (digitos.length > 8) {
      valor = `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5, 8)}/${digitos.slice(8)}`;
    } else if (digitos.length > 5) {
      valor = `${digitos.slice(0, 2)}.${digitos.slice(2, 5)}.${digitos.slice(5)}`;
    } else if (digitos.length > 2) {
      valor = `${digitos.slice(0, 2)}.${digitos.slice(2)}`;
    }
    this.formGroup.get('cnpj')?.setValue(valor);
  }

  aplicarMascaraTelefone(event: Event): void {
    const digitos = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 11);
    let valor = '';
    if (digitos.length > 10) {
      valor = `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
    } else if (digitos.length > 6) {
      valor = `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
    } else if (digitos.length > 2) {
      valor = `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    } else if (digitos.length > 0) {
      valor = `(${digitos}`;
    }
    this.formGroup.get('telefone')?.setValue(valor);
  }

  // Erros de validação do backend (RFC 7807): 422 com o array "errors".
  tratarErro(erro: HttpErrorResponse, mensagemPadrao: string): void {
    console.log(mensagemPadrao, erro);

    if ((erro.status === 422 || erro.status === 400) && Array.isArray(erro.error?.errors)) {
      erro.error.errors.forEach((fieldError: { field: string, message: string }) => {
        const control = this.formGroup.get(fieldError.field);
        if (control) {
          control.setErrors({ apiError: fieldError.message });
          control.markAsTouched();
        }
      });
      this.changeDetector.markForCheck();
      this.exibirMensagem(erro.error.detail ?? mensagemPadrao);
    } else if (erro.status === 401 || erro.status === 403) {
      this.exibirMensagem('Acesso negado. Informe um token de ADMIN válido na tela de lista.');
    } else {
      this.exibirMensagem(erro.error?.detail ?? mensagemPadrao);
    }
  }

  exibirMensagem(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 3000,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }

}

// Mesma conferência do @CNPJ do Hibernate Validator: 14 dígitos (com ou sem
// máscara) e os dois dígitos verificadores calculados por módulo 11.
export function cnpjValidator(control: AbstractControl): ValidationErrors | null {
  const valor: string = control.value ?? '';
  if (!valor) {
    return null; // o required já cobre o campo vazio
  }

  if (!/^(\d{14}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2})$/.test(valor)) {
    return { cnpj: true };
  }

  const digitos = valor.replace(/\D/g, '');
  if (/^(\d)\1{13}$/.test(digitos)) {
    return { cnpj: true };
  }

  const calcularDigito = (base: string): number => {
    let peso = base.length - 7;
    let soma = 0;
    for (const d of base) {
      soma += Number(d) * peso--;
      if (peso < 2) {
        peso = 9;
      }
    }
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const primeiro = calcularDigito(digitos.slice(0, 12));
  const segundo = calcularDigito(digitos.slice(0, 12) + primeiro);

  return primeiro === Number(digitos[12]) && segundo === Number(digitos[13]) ? null : { cnpj: true };
}

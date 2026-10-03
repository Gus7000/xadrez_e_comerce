import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatToolbarModule } from '@angular/material/toolbar';
import { Observable } from 'rxjs';
import { Cidade, EnderecoRequest, EnderecoResponse, Estado } from '../../../models/endereco.model';
import { AuthService } from '../../../services/auth.service';
import { EnderecoService } from '../../../services/endereco.service';

@Component({
  selector: 'app-endereco-form',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    MatToolbarModule
  ],
  templateUrl: './endereco-form.html',
  styleUrl: './endereco-form.css'
})
export class EnderecoForm implements OnInit {

  formGroup: FormGroup;
  token = '';
  enderecos: EnderecoResponse[] = [];
  estados: Estado[] = [];
  cidades: Cidade[] = [];
  consultandoCep = false;
  enderecoEditando: number | null = null;

  constructor(
    private formBuilder: FormBuilder,
    private enderecoService: EnderecoService,
    private authService: AuthService,
    private location: Location,
    private snackBar: MatSnackBar,
    private changeDetector: ChangeDetectorRef
  ) {
    this.formGroup = this.formBuilder.group({
      rua: ['', [Validators.required, Validators.maxLength(150)]],
      numero: ['', [Validators.required, Validators.maxLength(20)]],
      complemento: ['', Validators.maxLength(100)],
      bairro: ['', [Validators.required, Validators.maxLength(80)]],
      cep: ['', [Validators.required, Validators.pattern(/^\d{5}-?\d{3}$/)]],
      estadoId: [null, Validators.required],
      cidadeId: [null, Validators.required],
    });
  }

  ngOnInit(): void {
    this.token = this.authService.getToken() ?? '';
    this.carregarEstados();
    if (this.token) {
      this.carregarEnderecos();
    }
  }

  salvarToken(): void {
    this.authService.setToken(this.token);
    this.carregarEnderecos();
    this.exibirMensagem('Token armazenado nesta sessão.');
  }

  consultarCep(): void {
    const cepControl = this.formGroup.get('cep');
    const cep = (cepControl?.value ?? '').replace(/\D/g, '');
    cepControl?.setValue(this.formatarCep(cep), { emitEvent: false });
    this.formGroup.get('cidadeId')?.reset();
    this.formGroup.get('estadoId')?.reset();
    this.cidades = [];

    if (cep.length !== 8) {
      cepControl?.setErrors({ pattern: true });
      return;
    }

    this.consultandoCep = true;
    this.enderecoService.consultarCep(cep).subscribe({
      next: resposta => {
        this.consultandoCep = false;
        if (resposta.servicoIndisponivel) {
          this.exibirMensagem('O serviço de CEP está indisponível.');
          return;
        }
        if (resposta.erro || !resposta.ibge) {
          this.exibirMensagem('CEP não encontrado.');
          return;
        }

        this.formGroup.patchValue({
          rua: resposta.logradouro,
          bairro: resposta.bairro,
          complemento: resposta.complemento,
          cep: this.formatarCep(resposta.cep || cep)
        });
        this.buscarCidade(resposta.ibge);
      },
      error: erro => {
        this.consultandoCep = false;
        this.tratarErro(erro, 'Não foi possível consultar o CEP.');
      }
    });
  }

  buscarCidade(codigoIbge: string): void {
    this.enderecoService.findCidadeByCodigoIbge(codigoIbge).subscribe({
      next: cidade => {
        this.formGroup.patchValue({ estadoId: cidade.estadoId });
        this.carregarCidades(cidade.estadoId, cidade.id);
      },
      error: erro => {
        this.formGroup.get('cidadeId')?.reset();
        this.formGroup.get('estadoId')?.reset();
        this.cidades = [];
        this.tratarErro(erro, 'Município do CEP não está cadastrado.');
      }
    });
  }

  selecionarEstado(estadoId: number | null): void {
    this.formGroup.get('cidadeId')?.reset();
    this.cidades = [];
    if (estadoId != null) {
      this.carregarCidades(estadoId);
    }
  }

  salvar(): void {
    const cepControl = this.formGroup.get('cep');
    const cep = this.normalizarCep(cepControl?.value);
    cepControl?.setValue(this.formatarCep(cep), { emitEvent: false });
    cepControl?.updateValueAndValidity();

    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      this.exibirMensagem('Consulte um CEP válido e verifique os campos obrigatórios.');
      return;
    }

    const endereco: EnderecoRequest = {
      rua: this.formGroup.getRawValue().rua,
      numero: this.formGroup.getRawValue().numero,
      complemento: this.formGroup.getRawValue().complemento,
      bairro: this.formGroup.getRawValue().bairro,
      cep,
      cidadeId: this.formGroup.getRawValue().cidadeId
    };

    const operacao: Observable<unknown> = this.enderecoEditando == null
      ? this.enderecoService.create(endereco)
      : this.enderecoService.update(this.enderecoEditando, endereco);

    operacao.subscribe({
      next: () => {
        this.exibirMensagem(this.enderecoEditando == null
          ? 'Endereço cadastrado com sucesso.'
          : 'Endereço atualizado com sucesso.');
        this.cancelarEdicao();
        this.carregarEnderecos();
      },
      error: (erro: HttpErrorResponse) => this.tratarErro(erro, 'Não foi possível salvar o endereço.')
    });
  }

  editar(endereco: EnderecoResponse): void {
    this.enderecoEditando = endereco.id;
    this.formGroup.patchValue({
      rua: endereco.rua,
      numero: endereco.numero,
      complemento: endereco.complemento,
      bairro: endereco.bairro,
      cep: endereco.cep,
      estadoId: endereco.estado?.id,
      cidadeId: endereco.cidadeId,
    });
    if (endereco.estado?.id != null) {
      this.carregarCidades(endereco.estado.id, endereco.cidadeId);
    }
  }

  excluir(endereco: EnderecoResponse): void {
    this.enderecoService.delete(endereco.id).subscribe({
      next: () => {
        this.exibirMensagem('Endereço excluído com sucesso.');
        this.carregarEnderecos();
      },
      error: erro => this.tratarErro(erro, 'Não foi possível excluir o endereço.')
    });
  }

  cancelarEdicao(): void {
    this.enderecoEditando = null;
    this.formGroup.reset();
  }

  voltar(): void {
    this.location.back();
  }

  aplicarMascaraCep(event: Event): void {
    const cep = this.normalizarCep((event.target as HTMLInputElement).value);
    this.formGroup.get('cep')?.setValue(this.formatarCep(cep), { emitEvent: false });
  }

  private normalizarCep(valor: unknown): string {
    return String(valor ?? '').replace(/\D/g, '').slice(0, 8);
  }

  private formatarCep(cep: string): string {
    return cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
  }

  private carregarEnderecos(): void {
    this.enderecoService.findAll().subscribe({
      next: enderecos => this.enderecos = enderecos,
      error: erro => this.tratarErro(erro, 'Não foi possível carregar os endereços.')
    });
  }

  private carregarEstados(): void {
    this.enderecoService.findEstados().subscribe({
      next: estados => this.estados = estados,
      error: erro => this.tratarErro(erro, 'Não foi possível carregar os estados.')
    });
  }

  private carregarCidades(estadoId: number, cidadeId?: number): void {
    this.enderecoService.findCidadesByEstado(estadoId).subscribe({
      next: cidades => {
        this.cidades = cidades;
        if (cidadeId != null) {
          this.formGroup.get('cidadeId')?.setValue(cidadeId);
        }
      },
      error: erro => this.tratarErro(erro, 'Não foi possível carregar os municípios.')
    });
  }

  private tratarErro(erro: HttpErrorResponse, mensagemPadrao: string): void {
    if ((erro.status === 400 || erro.status === 422) && Array.isArray(erro.error?.errors)) {
      erro.error.errors.forEach((fieldError: { field: string; message: string }) => {
        this.formGroup.get(fieldError.field)?.setErrors({ apiError: fieldError.message });
      });
      this.changeDetector.markForCheck();
    }
    const mensagem = erro.status === 401 || erro.status === 403
      ? 'Informe um token CLIENTE válido do Keycloak.'
      : erro.error?.detail ?? mensagemPadrao;
    this.exibirMensagem(mensagem);
  }

  private exibirMensagem(mensagem: string): void {
    this.snackBar.open(mensagem, 'Fechar', {
      duration: 3500,
      horizontalPosition: 'center',
      verticalPosition: 'top'
    });
  }
}

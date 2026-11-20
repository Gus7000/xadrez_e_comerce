export interface ViaCepResponse {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  ibge: string;
  erro?: boolean;
  servicoIndisponivel?: boolean;
}

export interface Cidade {
  id: number;
  nome: string;
  codigoIbge: string;
  estadoId: number;
  uf: string;
  estadoNome: string;
}

export interface Estado {
  id: number;
  nome: string;
  uf: string;
}

export interface EnderecoRequest {
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cep: string;
  cidadeId: number;
}

export interface EnderecoResponse extends EnderecoRequest {
  id: number;
  cidade: string;
  codigoIbge: string;
  estado: Estado;
  dataCadastro: string;
}

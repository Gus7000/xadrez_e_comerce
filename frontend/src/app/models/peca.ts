import { Material } from './material.model';

export class Peca {
    id!: number;
    cor!: string;
    tipo!: string;
    material!: Material;
    diametroCm!: number;
    alturaCm!: number;
    dataCadastro?: string;
}

import { environment } from '../../environments/environment';

// Endereço do backend Quarkus, por ambiente: http://localhost:8080 no dev e nos testes,
// /api (mesma origem, via Nginx) no build de produção.
export const API_URL = environment.apiUrl;

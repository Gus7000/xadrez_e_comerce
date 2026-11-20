// Leitura do payload do JWT só para EXIBIR informações na tela (quem está logado, roles, validade).
// Não valida assinatura: quem valida o token é o backend (Quarkus OIDC).
export interface JwtInfo {
  usuario: string;
  email?: string;
  roles: string[];
  expiraEm: Date | null;
  expirado: boolean;
  emissor?: string;
}

export function lerJwt(token: string | null): JwtInfo | null {
  if (!token) {
    return null;
  }
  const partes = token.split('.');
  if (partes.length !== 3) {
    return null;
  }
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='))
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(json);
    const expiraEm = typeof payload.exp === 'number' ? new Date(payload.exp * 1000) : null;
    return {
      usuario: payload.preferred_username ?? payload.name ?? payload.sub ?? 'desconhecido',
      email: payload.email,
      roles: payload.realm_access?.roles ?? payload.groups ?? [],
      expiraEm,
      expirado: expiraEm != null && expiraEm.getTime() < Date.now(),
      emissor: payload.iss,
    };
  } catch {
    return null;
  }
}

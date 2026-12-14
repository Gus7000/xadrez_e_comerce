<#--
  Layout comum dos e-mails HTML do Keycloak com a identidade da Gambito Store.
  Substitui theme/base/email/html/template.ftl do Keycloak 25.0.2 (que é só
  <html><body><#nested></body></html>) e mantém a mesma macro "emailLayout": todos os
  e-mails do tema base (redefinição de senha, verificação de e-mail, ações exigidas...)
  passam por aqui. O corpo vem das mensagens (*BodyHtml) já sanitizado pelo Keycloak.
  Marca em texto: imagens em e-mail do Keycloak exigiriam URL pública completa.
  O realm roda sem internacionalização e as mensagens do tema estão em pt-BR.
-->
<#macro emailLayout>
<!DOCTYPE html>
<html lang="pt-BR" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Gambito Store</title>
<style>
  .gb-conteudo p { margin: 0 0 16px 0; }
  .gb-conteudo a { color: #775A19; text-decoration: underline; font-weight: bold; word-break: break-all; }
</style>
</head>
<body style="margin:0;padding:0;background-color:#FCF9F8;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FCF9F8" style="width:100%;background-color:#FCF9F8;">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="width:100%;max-width:600px;background-color:#FFFFFF;border:1px solid #D2C4BB;border-collapse:collapse;">
        <tr>
          <td align="center" bgcolor="#322214" style="background-color:#322214;padding:28px 24px;">
            <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:40px;letter-spacing:3px;color:#FCF9F8;">GAMBITO</p>
            <p style="margin:6px 0 0 0;font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:14px;font-weight:bold;letter-spacing:6px;color:#E7C365;">STORE</p>
          </td>
        </tr>
        <tr>
          <td class="gb-conteudo" style="padding:32px 32px 16px 32px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;color:#322214;">
            <#nested>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 32px;border-top:1px solid #D2C4BB;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;color:#5C4A3D;">
            <p style="margin:0 0 4px 0;font-family:Georgia,'Times New Roman',serif;font-size:16px;line-height:24px;color:#322214;">Gambito Store</p>
            <p style="margin:0;">Este é um e-mail automático da sua conta na Gambito Store. Por favor, não responda: as respostas não são lidas.</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
</#macro>

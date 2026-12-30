# Notinhas — gerar APK sem computador

Este projeto está preparado para compilar o aplicativo Android usando o GitHub Actions (compilação na nuvem). O APK gerado será um APK de depuração instalável diretamente no Android. Não é necessário instalar Android Studio nem ter um computador.

## Passos pelo celular

1. Entre em https://github.com e crie uma conta ou entre na sua conta.
2. Crie um repositório novo chamado `notinhas-android`. Pode deixar como **Private**.
3. No repositório, use **Add file → Upload files**. Envie o conteúdo desta pasta (não envie apenas o ZIP). É importante manter a pasta `.github/workflows` e o arquivo `android-apk.yml` no caminho indicado.
4. Toque em **Commit changes** para salvar os arquivos na branch `main`.
5. Abra a aba **Actions** do repositório. Se aparecer uma confirmação para habilitar workflows, habilite.
6. Se o fluxo não iniciar automaticamente, abra **Gerar APK Android** e toque em **Run workflow**.
7. Aguarde a execução terminar com um visto verde. Abra a execução concluída, vá até **Artifacts** e baixe `Notinhas-APK`.
8. Extraia o ZIP baixado no celular. Dentro dele estará `app-debug.apk`. Toque no APK e permita instalar apps dessa fonte, se o Android pedir.

## O que será compilado

- Nome: Notinhas
- Identificador Android: `com.notinhas.app`
- Saída: APK de depuração (`app-debug.apk`)
- O código original do app foi mantido; o pacote Android é criado durante a compilação na nuvem.

## Observações importantes

- O OCR usa Tesseract.js carregado de uma CDN e os modelos de japonês/inglês são baixados quando necessário. Portanto, a leitura por foto precisa de internet na primeira utilização (e pode precisar novamente conforme o cache do Android).
- Os registros continuam armazenados localmente no armazenamento do app. Antes de desinstalar ou trocar de aparelho, use **Exportar backup** e guarde o JSON. Dados locais do navegador não são automaticamente migrados para o APK.
- Este APK de depuração é adequado para instalação e teste pessoal. Para publicar na Play Store ou distribuir atualizações assinadas, será necessário configurar uma chave de assinatura de lançamento.

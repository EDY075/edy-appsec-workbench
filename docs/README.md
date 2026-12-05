# Documentação — EDY AppSec Workbench

Índice central da documentação técnica, arquitetural e operacional do **EDY AppSec Workbench**.

## Estrutura

| Pasta / Documento | Conteúdo |
| --- | --- |
| [architecture/README.md](architecture/README.md) | Arquitetura frontend/local-bridge, fluxo de dados, carregamento sob demanda das 85 skills e orçamento de bundle |
| [guides/QUICKSTART.md](guides/QUICKSTART.md) | Instalação no Windows, Ponte Local (`iniciar-ponte-local.ps1`), rotação de contas IA e publicação no GitHub Pages |
| [guides/FEATURES.md](guides/FEATURES.md) | Referência completa de cada tela: Alvos, Mapa de Fluxo, Agente/CVEs, 85 Skills, Multi-LLM, 7-Gate/CVSS 3.1 e Trilha SHA-256 |
| [security/THREAT_MODEL.md](security/THREAT_MODEL.md) | Princípios defensivos, fronteiras de segurança, isolamento de chaves BYOK e integridade forense |
| [workflows/deploy-pages.yml.example](workflows/deploy-pages.yml.example) | Template pronto de GitHub Actions para deploy contínuo no GitHub Pages |
| [assets/](assets/) | Banner de capa e capturas oficiais de tela (`1440x900`) |
| [media/](media/) | Demonstração animada em GIF (`edy-appsec-tour.gif`) e vídeo MP4 (`edy-appsec-tour.mp4`) |

## Documentos na raiz do repositório

- [README.md](../README.md) — visão geral executiva, vídeo/GIF e tour do produto
- [CHANGELOG.md](../CHANGELOG.md) — histórico versionado de entregas
- [CONTRIBUTING.md](../CONTRIBUTING.md) — guia de contribuição e padrão de qualidade
- [SECURITY.md](../SECURITY.md) — política de divulgação responsável e garantias de privacidade
- [LICENSE](../LICENSE) — licença MIT do código e atribuição CC BY 4.0 do catálogo `Claude-BugHunter`

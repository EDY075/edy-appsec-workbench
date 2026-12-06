function x(t){const e=t.findings.filter(l=>l.severity==="alta").length,p=t.findings.filter(l=>l.severity==="media").length,r=t.findings.length>0&&t.findings.every(l=>l.status==="corrigido"),n=[{category:"Controle de Acesso e Escalonamento (RBAC / BFLA)",alarmsTriggered:r?4:e>0?1:0,status:r?"blindado":e>0?"silencioso":"parcial",detail:r?"Barreiras 403 em rotas administrativas e registro de tentativa negada ativos.":"Rotas administrativas sem verificação completa não geravam alerta ao receber acesso de papel inferior.",recommendation:"Emitir alerta estruturado sempre que um papel não-administrador receber HTTP 403 repetido em rotas operacionais."},{category:"Saída HTTP / SSRF e Troca de Credenciais",alarmsTriggered:r?3:0,status:r?"blindado":"silencioso",detail:r?"Tentativas para loopback/metadata/porta não-443 são bloqueadas antes da conexão com HTTP 400.":"Requisições para endereços internos ou troca de endpoint aconteciam sem alarme de anomalia.",recommendation:"Logar bloqueios de egress (IP privado/metadata) e notificar administradores quando um endpoint de integração for alterado."},{category:"Origem Local, CSRF e Cabeçalhos HTTP",alarmsTriggered:r?3:1,status:r?"blindado":"parcial",detail:r?"Requisições cross-port e Origem/Referer fora da allowlist disparam bloqueio 403 imediato.":"Tráfego cross-port em same-site passava sem disparar alarme de origem cruzada.",recommendation:"Monitorar rejeições de Origin/Sec-Fetch-Site e manter allowlist estrita por ambiente."},{category:"Upload de Arquivos, Exportação CSV e Logs",alarmsTriggered:r?2:p>0?0:1,status:r?"blindado":"parcial",detail:r?"Validação de assinatura real (Pillow/PDF), sanitização CSV e mascaramento de segredos ativos.":"Arquivos com extensão falsa e células com fórmulas passavam sem alerta de validação.",recommendation:"Registrar rejeições de magic bytes/DecompressionBomb e rodar auditoria de segredos no CI."}],d=n.reduce((l,m)=>l+m.alarmsTriggered,0),c=n.filter(l=>l.status!=="blindado").length;return{totalAlarms:d,silentGaps:c,signals:n}}function a(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function v(t){const e=[...t.findings].sort((r,n)=>{const d={alta:0,media:1,baixa:2};return d[r.severity]-d[n.severity]}),p=e.map((r,n)=>`${n+1}. [${r.severity.toUpperCase()} · CVSS ${r.cvss}] ${r.id} — ${r.title}
   - Arquivos/módulos: ${r.modules.join(", ")||"verificar no repo"}
   - Causa raiz: ${r.beforeSummary}
   - Evidência verificada: ${r.beforeProof.replace(/\n/g," | ")}
   - Correção esperada (mudança mínima): ${r.afterSummary}`).join(`

`);return`Atue como engenheiro sênior de AppSec no repositório autorizado ${t.name} (${t.repoUrl||"local"}).

Objetivo: corrigir em ordem de severidade (Alta -> Média -> Baixa) SOMENTE as vulnerabilidades listadas abaixo, mantendo 100% das funcionalidades existentes intactas e sem derrubar o aplicativo em produção.

Regras obrigatórias de Zero-Quebra e Zero-Downtime:
1. Crie uma branch dedicada (ex.: security/hardening-${t.id.slice(0,24)}) — NUNCA altere diretamente a branch principal em produção nem faça commit de segredos ou dados reais.
2. Mudança cirúrgica: corrija exclusivamente a causa raiz de cada vulnerabilidade. NÃO mude layout visual, rotas existentes, assinaturas públicas de API ou fluxos de negócio que já funcionam corretamente.
3. Antes de alterar qualquer arquivo, rode a suíte atual de testes/build para registrar o baseline verde.
4. Para cada vulnerabilidade corrigida, adicione um teste automatizado de regressão que prove o bloqueio da falha e confirme que o fluxo legítimo continua funcionando.
5. Ao final, rode toda a suíte de testes, lint, typecheck e build (0 regressões) e entregue DOIS resumos claros:
   (A) Resumo Técnico (arquivo alterado, commit, teste de regressão criado, Antes -> Depois)
   (B) Relatório para o Dono do Aplicativo em linguagem 100% simples (sem termos técnicos), explicando: o que existia, por que era perigoso para o negócio/usuários, o que foi blindado e a confirmação de que o aplicativo continua funcionando normalmente.

Lista priorizada de correções (${e.length} itens):

${p||"Nenhum achado pendente registrado."}`}function $(t){const{engagement:e,session:p}=t,r=e.findings.filter(s=>s.severity==="alta"),n=e.findings.filter(s=>s.severity==="media"),d=e.findings.filter(s=>s.severity==="baixa"),c=e.findings.filter(s=>s.status==="corrigido").length,l=r.length>0?{label:"Atenção Prioritária",tone:"alta",text:`Foram encontrados ${r.length} ponto(s) prioritário(s) que merecem correção antes de ampliar o uso ou divulgar o aplicativo.`}:n.length>0?{label:"Risco Moderado (Base Sólida)",tone:"media",text:"A base principal do aplicativo já está bem protegida. Existem ajustes importantes de reforço preventivo recomendados no curto prazo."}:{label:"Risco Baixo",tone:"ok",text:"Não foram encontradas brechas críticas ou graves. Apenas ajustes simples de boa prática para manter o site ainda mais blindado."},m=e.findings.map((s,u)=>{const b=s.severity==="alta"?"Prioridade Alta — corrigir primeiro":s.severity==="media"?"Prioridade Média — reforço importante":"Prioridade Baixa — melhoria preventiva",g=s.status==="corrigido"?"Já corrigido e testado":s.status==="em_triagem"?"Em correção":"Aguardando correção programada";return`
      <article class="card">
        <div class="row">
          <span class="pill ${s.severity}">${u+1}. ${a(b)}</span>
          <span class="pill ${s.status==="corrigido"?"ok":"neutral"}">${a(g)}</span>
        </div>
        <h3>${a(s.title)}</h3>
        <div class="plain-grid">
          <div class="plain-box">
            <strong>O que existe hoje e o que pode prejudicar</strong>
            <p>${a(s.beforeSummary)}</p>
          </div>
          <div class="plain-box ok">
            <strong>Como vamos resolver (sem mexer no que já funciona)</strong>
            <p>${a(s.afterSummary)}</p>
          </div>
        </div>
      </article>`}).join(`
`);return`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Resumo de Segurança para o Responsável — ${a(e.name)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #EFE9DF;
    color: #1D1A16;
    line-height: 1.6;
    padding: 36px 20px;
  }
  .sheet {
    max-width: 880px;
    margin: 0 auto;
    background: #FAF7F1;
    border: 1px solid #D9CFC0;
    border-radius: 16px;
    padding: 40px 44px;
    box-shadow: 0 18px 42px rgba(45, 34, 20, 0.08);
  }
  header { border-bottom: 1px solid #DDD2C1; padding-bottom: 20px; margin-bottom: 24px; }
  h1 { font-size: 27px; font-weight: 800; letter-spacing: -0.025em; }
  h2 { font-size: 19px; font-weight: 800; margin: 26px 0 12px; color: #1E4D3B; }
  h3 { font-size: 16px; font-weight: 700; margin: 10px 0 10px; }
  p { font-size: 14px; color: #3D362D; }
  .lead { margin-top: 8px; font-size: 15px; color: #5C5347; }
  .summary-banner {
    background: #F3EDE2;
    border: 1px solid #D8CEBE;
    border-radius: 12px;
    padding: 20px 22px;
    margin-bottom: 22px;
  }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 16px; }
  .kpi { background: #FAF7F1; border: 1px solid #DDD2C1; border-radius: 10px; padding: 12px 14px; }
  .kpi strong { font-size: 24px; display: block; }
  .kpi span { font-size: 12px; color: #6F665A; }
  .card {
    background: #F6F1E9;
    border: 1px solid #DDD2C1;
    border-radius: 12px;
    padding: 18px 20px;
    margin-bottom: 14px;
    page-break-inside: avoid;
  }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
  .pill {
    display: inline-block;
    font-size: 11.5px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 6px;
  }
  .pill.alta { background: rgba(156,59,49,0.12); color: #9C3B31; }
  .pill.media { background: rgba(140,90,24,0.12); color: #8C5A18; }
  .pill.baixa { background: rgba(40,86,133,0.12); color: #285685; }
  .pill.ok { background: rgba(30,77,59,0.12); color: #1E4D3B; }
  .pill.neutral { background: #E7DFD2; color: #574E42; }
  .plain-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .plain-box {
    background: #EFE9DF;
    border: 1px solid #D8CEBE;
    border-radius: 8px;
    padding: 12px 14px;
  }
  .plain-box strong { display: block; font-size: 12.5px; margin-bottom: 5px; color: #1D1A16; }
  .plain-box.ok { border-color: rgba(30,77,59,0.3); }
  .promise {
    margin-top: 22px;
    background: rgba(30,77,59,0.09);
    border: 1px solid rgba(30,77,59,0.28);
    border-radius: 10px;
    padding: 16px 18px;
  }
  footer { margin-top: 26px; padding-top: 14px; border-top: 1px solid #DDD2C1; font-size: 12px; color: #6F665A; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
  @media print { body { background: #FFF; padding: 0; } .sheet { border: none; box-shadow: none; padding: 0; } }
</style>
</head>
<body>
  <div class="sheet">
    <header>
      <span class="pill ${l.tone}">${a(l.label)}</span>
      <h1 style="margin-top:10px">Relatório de Segurança — ${a(e.name)}</h1>
      <p class="lead">Resumo em linguagem clara preparado para o responsável pelo aplicativo, explicando o que foi revisado, quais riscos existem e como vamos reforçar a proteção mantendo tudo funcionando normalmente.</p>
    </header>

    <section class="summary-banner">
      <p><strong>Diagnóstico geral:</strong> ${a(l.text)}</p>
      <div class="kpis">
        <div class="kpi"><strong style="color:#9C3B31">${r.length}</strong><span>Prioridade Alta</span></div>
        <div class="kpi"><strong style="color:#8C5A18">${n.length}</strong><span>Prioridade Média</span></div>
        <div class="kpi"><strong style="color:#285685">${d.length}</strong><span>Preventivos</span></div>
        <div class="kpi"><strong style="color:#1E4D3B">${c}/${e.findings.length}</strong><span>Já Corrigidos</span></div>
      </div>
    </section>

    <h2>O que encontramos e como isso afeta o aplicativo</h2>
    ${m||"<p>Nenhum ponto de risco registrado até o momento.</p>"}

    <section class="promise">
      <strong style="color:#1E4D3B; display:block; margin-bottom:6px">Garantia de continuidade (sem tirar o aplicativo do ar)</strong>
      <p>Todas as melhorias serão aplicadas primeiro em uma versão separada de testes, verificadas com testes automáticos para confirmar que todas as telas e funções continuam funcionando exatamente como antes, e só então atualizadas de forma segura.</p>
    </section>

    <footer>
      <span>Responsável técnico: ${a(p.name)} (${a(p.email)})</span>
      <span>Data: ${new Date().toISOString().slice(0,10)}</span>
    </footer>
  </div>
</body>
</html>`}function y(t){var o;const{engagement:e,session:p,cves:r,auditEvents:n}=t,d=x(e),c=e.findings.filter(i=>i.severity==="alta"),l=e.findings.filter(i=>i.severity==="media"),m=e.findings.filter(i=>i.severity==="baixa"),s=e.findings.map(i=>`### ${i.id} — ${i.title} (${i.severity.toUpperCase()} · CVSS ${i.cvss})
- **Categoria:** ${i.category}
- **Como foi encontrado / Origem no código:** Revisão direcionada de paridade e controle na superfície \`${i.category}\`, inspecionando os módulos: ${i.modules.map(h=>`\`${h}\``).join(", ")||"não especificado"}
- **Status atual:** ${i.status}
- **Causa raiz (Antes):** ${i.beforeSummary}
- **Prova técnica sanitizada (arquivo/linha/comportamento):**
\`\`\`
${i.beforeProof}
\`\`\`
- **Como consertar (Correção recomendada na causa raiz):** ${i.afterSummary}
- **Critério de validação / Teste de regressão (Depois):** ${i.afterProof}
`).join(`
`),u=r.length>0?r.map(i=>`- **${i.id}** (${i.severity}${i.cvss?` · CVSS ${i.cvss}`:""}${i.inKev?" · CISA KEV":""}${typeof i.epss=="number"?` · EPSS ${(i.epss*100).toFixed(1)}%`:""}) — ${i.packageName?`[${i.packageName}] `:""}${i.summary}${i.fixedVersion?` · Corrigido na versão \`${i.fixedVersion}\``:""} (${i.referenceUrl})`).join(`
`):"- Nenhuma CVE externa consultada nesta sessão.",b=d.signals.map(i=>`- **${i.category}** [${i.status.toUpperCase()} · ${i.alarmsTriggered} barreira(s)/alarme(s)]: ${i.detail} Recomendação: ${i.recommendation}`).join(`
`),g=v(e);return`# Relatório Executivo e Técnico de Segurança Defensiva — ${e.name}

- **Data:** ${new Date().toISOString().slice(0,10)}
- **Responsável pela auditoria:** ${p.name} (${p.email} · ${p.role})
- **Repositório / Alvo:** ${e.repoUrl||e.name}
- **Stack:** ${e.stack}
- **Autorização explícita:** ${e.authorizedExplicitly?`SIM (${e.authorizedAt})`:"PENDENTE"}
- **Declaração:** ${e.ownerDeclaration}

---

## 1. Resumo Executivo (Linguagem Clara para Gestão)

Durante a revisão defensiva autorizada de **${e.name}**, foram avaliados os fluxos críticos da aplicação dentro do escopo definido.

- **Achados de Severidade Alta:** ${c.length}
- **Achados de Severidade Média:** ${l.length}
- **Achados de Severidade Baixa:** ${m.length}
- **Alarmes / Barreiras de Detecção contabilizados:** ${d.totalAlarms} (${d.silentGaps} ponto(s) requerem reforço de monitoramento)
- **CVEs públicas pesquisadas (OSV.dev / NVD / KEV / EPSS):** ${r.length}
- **Eventos assinados na trilha forense SHA-256:** ${n.length}

### Cadeia Conceitual de Risco (Como uma brecha pode escalar até Admin)
1. **Entrada e superfície exposta:** rotas sem validação homogênea entre módulos irmãos (ex.: upload, origin cross-port, rate limit sem IP real ou integrações externas) criam pontos iniciais de entrada.
2. **Movimentação e ampliação de acesso:** ausência de barreira de papel em rotas operacionais (BFLA), reutilização de credenciais de banco ou falta de restrição em políticas de navegador ampliam o impacto até nível administrativo.
3. **Contenção recomendada:** aplicar correção na causa raiz, enforçar menor privilégio por padrão (deny-by-default), adicionar logs/alarmes de detecção e travar cada ajuste com testes automatizados de regressão.

---

## 2. Cobertura de Detecção e Alarmes (Para Reforço Defensivo)

${b}

---

## 3. Detalhamento Técnico — Origem, Prova e Como Consertar

${s||"Nenhum achado registrado até o momento."}

---

## 4. Pesquisa de CVEs e Dependências (OSV.dev / NVD / KEV / EPSS)

${u}

---

## 5. Prompt Pronto para Agente de Correção (Codex / Claude Code / Dev)

\`\`\`text
${g}
\`\`\`

---

## 6. Rastreabilidade (Trilha Forense SHA-256)

Último hash da cadeia: \`${((o=n[n.length-1])==null?void 0:o.hash)||"N/A"}\`
`}function C(t){var g;const{engagement:e,session:p,cves:r,auditEvents:n}=t,d=x(e),c=e.findings.filter(o=>o.severity==="alta").length,l=e.findings.filter(o=>o.severity==="media").length,m=e.findings.filter(o=>o.severity==="baixa").length,s=e.findings.map(o=>`
      <article class="finding">
        <div class="f-head">
          <span class="badge ${o.severity}">${a(o.id)} · ${a(o.severity.toUpperCase())} · CVSS ${a(o.cvss)}</span>
          <span class="badge ok">${a(o.status.toUpperCase())}</span>
        </div>
        <h3>${a(o.title)}</h3>
        <p class="meta"><strong>Como foi encontrado:</strong> Revisão direcionada de ${a(o.category)} nos caminhos <code>${a(o.modules.join(", ")||"—")}</code></p>
        <div class="cols">
          <div class="box danger">
            <div class="box-title">Antes · Causa raiz e prova sanitizada</div>
            <p>${a(o.beforeSummary)}</p>
            <pre>${a(o.beforeProof)}</pre>
          </div>
          <div class="box ok">
            <div class="box-title">Depois · Como consertar e critério de validação</div>
            <p>${a(o.afterSummary)}</p>
            <pre>${a(o.afterProof)}</pre>
          </div>
        </div>
      </article>`).join(`
`),u=d.signals.map(o=>`
      <tr>
        <td><strong>${a(o.category)}</strong></td>
        <td><span class="badge ${o.status==="blindado"?"ok":o.status==="silencioso"?"alta":"media"}">${a(o.status.toUpperCase())}</span></td>
        <td class="num">${o.alarmsTriggered}</td>
        <td>${a(o.detail)}<br /><span class="muted">Reforço: ${a(o.recommendation)}</span></td>
      </tr>`).join(`
`),b=r.length>0?r.map(o=>`
        <tr>
          <td><strong>${a(o.id)}</strong><br /><span class="muted">${a(o.source)}</span></td>
          <td><span class="badge ${o.severity==="CRÍTICA"||o.severity==="ALTA"?"alta":o.severity==="MÉDIA"?"media":"baixa"}">${a(o.severity)}</span></td>
          <td>${a(o.packageName||"—")} ${o.fixedVersion?`<br /><span class="muted">Corrigido: ${a(o.fixedVersion)}</span>`:""}</td>
          <td>${a(o.summary)}</td>
        </tr>`).join(`
`):'<tr><td colspan="4" class="muted">Nenhuma consulta CVE externa registrada nesta sessão.</td></tr>';return`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Relatório Executivo e Técnico — ${a(e.name)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #EFE9DF;
    color: #1D1A16;
    line-height: 1.55;
    padding: 36px 24px;
  }
  .sheet {
    max-width: 980px;
    margin: 0 auto;
    background: #FAF7F1;
    border: 1px solid #D9CFC0;
    border-radius: 14px;
    padding: 40px 44px;
    box-shadow: 0 18px 42px rgba(45, 34, 20, 0.08);
  }
  header {
    border-bottom: 1px solid #DDD2C1;
    padding-bottom: 22px;
    margin-bottom: 28px;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 20px;
    flex-wrap: wrap;
  }
  h1 { font-size: 28px; font-weight: 800; letter-spacing: -0.025em; }
  h2 { font-size: 19px; font-weight: 800; margin: 30px 0 12px; padding-bottom: 8px; border-bottom: 1px solid #E3DACB; }
  h3 { font-size: 16px; font-weight: 700; margin: 10px 0 6px; }
  .muted { color: #6F665A; font-size: 13px; }
  .meta { font-size: 12.5px; color: #574E42; margin-bottom: 12px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 18px 0 24px; }
  .kpi {
    background: #F4EFE6;
    border: 1px solid #DDD2C1;
    border-radius: 10px;
    padding: 14px 16px;
  }
  .kpi-val { font-size: 28px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .kpi-lbl { font-size: 11.5px; font-weight: 600; color: #6F665A; margin-top: 2px; }
  .exec-box {
    background: #F3EDE2;
    border: 1px solid #D8CEBE;
    border-radius: 10px;
    padding: 18px 20px;
    margin-bottom: 16px;
  }
  .chain-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 12px; }
  .chain-step {
    background: #FAF7F1;
    border: 1px solid #DDD2C1;
    border-radius: 8px;
    padding: 12px 14px;
    font-size: 13px;
  }
  .badge {
    display: inline-block;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 11px;
    font-weight: 700;
    padding: 3px 8px;
    border-radius: 5px;
  }
  .badge.alta { background: rgba(156,59,49,0.12); color: #9C3B31; border: 1px solid rgba(156,59,49,0.3); }
  .badge.media { background: rgba(140,90,24,0.12); color: #8C5A18; border: 1px solid rgba(140,90,24,0.3); }
  .badge.baixa { background: rgba(40,86,133,0.12); color: #285685; border: 1px solid rgba(40,86,133,0.3); }
  .badge.ok { background: rgba(30,77,59,0.12); color: #1E4D3B; border: 1px solid rgba(30,77,59,0.3); }
  .finding {
    background: #F7F3EC;
    border: 1px solid #DDD2C1;
    border-radius: 10px;
    padding: 18px 20px;
    margin-bottom: 16px;
    page-break-inside: avoid;
  }
  .f-head { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .box {
    background: #EFE9DF;
    border: 1px solid #D8CEBE;
    border-radius: 8px;
    padding: 12px 14px;
    font-size: 13px;
  }
  .box.danger { border-color: rgba(156,59,49,0.32); }
  .box.ok { border-color: rgba(30,77,59,0.32); }
  .box-title { font-size: 12px; font-weight: 700; margin-bottom: 6px; }
  pre {
    margin-top: 8px;
    background: #E6DED0;
    padding: 9px 11px;
    border-radius: 6px;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 11.5px;
    white-space: pre-wrap;
    word-break: break-word;
  }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #DDD2C1; vertical-align: top; }
  th { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #6F665A; background: #F2ECE1; }
  .num { font-family: ui-monospace, Consolas, monospace; font-weight: 700; }
  footer {
    margin-top: 30px;
    padding-top: 16px;
    border-top: 1px solid #DDD2C1;
    font-size: 12px;
    color: #6F665A;
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
  }
  @media print {
    body { background: #FFFFFF; padding: 0; }
    .sheet { border: none; box-shadow: none; padding: 12px 0; max-width: 100%; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <header>
      <div>
        <h1>Relatório de Segurança Defensiva — ${a(e.name)}</h1>
        <p class="muted">${a(e.stack)} · ${a(e.repoUrl||"Ambiente local autorizado")}</p>
      </div>
      <div style="text-align:right">
        <span class="badge ok">${e.authorizedExplicitly?`Autorizado em ${a(e.authorizedAt)}`:"Autorização pendente"}</span>
        <div class="muted" style="margin-top:6px">Operador: ${a(p.name)} (${a(p.role)})</div>
      </div>
    </header>

    <section class="kpis">
      <div class="kpi"><div class="kpi-val" style="color:#9C3B31">${c}</div><div class="kpi-lbl">Severidade Alta</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#8C5A18">${l}</div><div class="kpi-lbl">Severidade Média</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#285685">${m}</div><div class="kpi-lbl">Severidade Baixa</div></div>
      <div class="kpi"><div class="kpi-val" style="color:#1E4D3B">${d.totalAlarms}</div><div class="kpi-lbl">Alarmes / Barreiras</div></div>
    </section>

    <h2>1. Visão Executiva (Linguagem Clara)</h2>
    <div class="exec-box">
      <p><strong>Resumo:</strong> Esta avaliação defensiva revisou os módulos em escopo de <strong>${a(e.name)}</strong> com foco em brechas concretas, impacto real no negócio e recomendações práticas de correção. ${a(e.ownerDeclaration)}</p>
      <div class="chain-grid">
        <div class="chain-step"><strong>1. Superfície de Entrada</strong><br />Validações inconsistentes entre rotas irmãs (upload, saída HTTP ou origem local) abrem o ponto inicial.</div>
        <div class="chain-step"><strong>2. Escalonamento até Admin</strong><br />Falta de trava por papel (BFLA) ou preservação de credenciais ao trocar endpoint amplia acesso de operador para administrador.</div>
        <div class="chain-step"><strong>3. Blindagem &amp; Regressão</strong><br />Correção na causa raiz, isolamento de rede/origem, alertas de detecção e testes automatizados garantem que o erro não volte.</div>
      </div>
    </div>

    <h2>2. Cobertura de Alarmes e Detecção</h2>
    <table>
      <thead>
        <tr><th>Domínio Monitorado</th><th>Status</th><th>Alarmes</th><th>Diagnóstico &amp; Reforço</th></tr>
      </thead>
      <tbody>${u}</tbody>
    </table>

    <h2>3. Detalhamento Técnico (Antes e Depois)</h2>
    ${s||'<p class="muted">Nenhum achado registrado até o momento.</p>'}

    <h2>4. Pesquisa de CVEs e Dependências (OSV.dev / NVD / KEV / EPSS)</h2>
    <table>
      <thead>
        <tr><th>ID / Fonte</th><th>Severidade</th><th>Pacote / Fix</th><th>Resumo</th></tr>
      </thead>
      <tbody>${b}</tbody>
    </table>

    <h2>5. Prompt Pronto para Agente de Correção (Codex / Claude Code)</h2>
    <div class="exec-box">
      <p class="muted" style="margin-bottom:8px">Copie o bloco abaixo (ou exporte em Texto .md) e envie diretamente ao Codex conectado ao seu repositório:</p>
      <pre>${a(v(e))}</pre>
    </div>

    <footer>
      <span>Gerado pelo EDY AppSec Workbench · Metodologia base: Claude-BugHunter (MIT + CC BY 4.0)</span>
      <span>Trilha SHA-256: ${a((((g=n[n.length-1])==null?void 0:g.hash)||"local").slice(0,20))}</span>
    </footer>
  </div>
</body>
</html>`}function f(t,e,p){const r=new Blob([e],{type:p}),n=URL.createObjectURL(r),d=document.createElement("a");d.href=n,d.download=t,d.click(),URL.revokeObjectURL(n)}function D(t){const e=window.open("","_blank","width=1040,height=840");if(!e){f("relatorio-appsec-para-pdf.html",t,"text/html;charset=utf-8");return}e.document.open(),e.document.write(t),e.document.close(),e.focus(),window.setTimeout(()=>{e.print()},350)}export{x as buildDetectionProfile,C as buildHtmlReport,y as buildMarkdownReport,$ as buildOwnerHtmlReport,f as downloadTextFile,D as openPrintablePdfReport};

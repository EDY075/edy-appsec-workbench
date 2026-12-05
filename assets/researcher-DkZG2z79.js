import{c as T}from"./index-Dm-hxNpi.js";/**
 * @license lucide-react v0.511.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b=[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]],S=T("key-round",b);async function x(){const o="http://127.0.0.1:4295";try{const e=await fetch(`${o}/api/bridge/status`);return e.ok?await e.json():null}catch{return null}}async function C(o){var l;const e=o.accounts.find(a=>a.id===o.primaryId)??o.accounts[0],t=o.autoRotate?[e,...o.accounts.filter(a=>a.id!==e.id)]:[e];let c=null;for(let a=0;a<t.length;a++){const n=t[a];try{return{...await k({providerId:n.providerId,endpoint:n.endpoint,model:n.model,apiKey:n.sessionApiKey,systemPrompt:o.systemPrompt,userPrompt:o.userPrompt}),accountUsed:n.label}}catch(i){const r=i instanceof Error?i.message:"Falha na chamada";c=new Error(r);const m=/HTTP (429|402|503)|rate|quota|limit/i.test(r),u=t[a+1];if(o.autoRotate&&m&&u){(l=o.onRotated)==null||l.call(o,n.label,u.label,r);continue}throw c}}throw c??new Error("Nenhuma conta IA disponível.")}function z({engagement:o,selectedSkills:e,focusGoal:t,codeContext:c}){const l=e.length>0?e.map(r=>`\`${r.id}\``).join(", "):"`bb-methodology`, `triage-validation`, `evidence-hygiene`, `report-writing`",a=o.inScope.length?o.inScope.map(r=>`  - ${r}`).join(`
`):"  - [Defina os arquivos/rotas autorizados]",n=o.outOfScope.length?o.outOfScope.map(r=>`  - ${r}`).join(`
`):"  - Serviços de terceiros, produção sem autorização e dados reais de usuários",i=c.trim()?`
### 5. Código / Artefatos Locais Fornecidos para Revisão
\`\`\`
${c.trim().slice(0,18e3)}
\`\`\`
`:"";return`Você está atuando como engenheiro sênior de AppSec / segurança defensiva em uma auditoria AUTORIZADA.
Utilize as skills selecionadas do bundle Claude-BugHunter: ${l}.

### 1. Autorização Explícita e Contexto (Part 0)
- Projeto / Repositório: ${o.name} (${o.repoUrl||"local"})
- Stack: ${o.stack||"Não informada"}
- Tipo de engajamento: ${o.type}
- Declaração de autorização: ${o.ownerDeclaration||"Confirmada explicitamente pelo proprietário/responsável."}
- Autorização explícita confirmada: ${o.authorizedExplicitly?`SIM (${o.authorizedAt})`:"PENDENTE — NÃO EXECUTAR ATÉ CONFIRMAR"}
- Objetivo desta varredura: ${t||"Auditar superfície de ataque, identificar vulnerabilidades reais (Alta, Média, Baixa) e propor correções defensivas + testes de regressão."}

### 2. Escopo Estrito
- IN-SCOPE (autorizado):
${a}
- OUT-OF-SCOPE (proibido):
${n}
- Limite operacional / Rate limit: ${o.rateLimit||"Ambiente local/isolado, sem tráfego externo"}

### 3. Regras de Disciplina e Validação
- Foque em vulnerabilidades concretas com causa raiz verificável no código ou em servidor local (evite alertas genéricos).
- Priorize lacunas de paridade entre módulos irmãos (ex.: validação que existe em uma rota e falta em outra).
- Aplique obrigatoriamente o **7-Question Gate** (\`triage-validation\`) antes de classificar qualquer achado como reportável.
- Para cada achado confirmado, entregue:
  1. Severidade (Alta / Média / Baixa) e CVSS estimado
  2. Arquivo e linha afetados + prova reproduzível sanitizada (sem segredos/PII)
  3. Correção defensiva concreta no código
  4. Caso de teste automatizado de regressão para travar a correção

### 4. Formato de Saída Esperado
Responda em Português do Brasil com:
- Resumo executivo e mapa de riscos por severidade
- Catálogo estruturado dos achados (Antes -> Causa Raiz -> Correção -> Teste de Regressão)
- Lista de itens descartados no 7-Question Gate (para transparência)
${i}`}async function k({providerId:o,endpoint:e,model:t,apiKey:c,systemPrompt:l,userPrompt:a}){var v,y,$,g,A,w;const n=e.trim();if(!/^https?:\/\//i.test(n))throw new Error("Informe um endpoint HTTP/HTTPS válido para o provedor escolhido.");const i={"Content-Type":"application/json"},r=o==="anthropic";c.trim()&&(r?(i["x-api-key"]=c.trim(),i["anthropic-version"]="2023-06-01"):i.Authorization=`Bearer ${c.trim()}`),o==="openrouter"&&(i["HTTP-Referer"]=window.location.origin,i["X-Title"]="EDY AppSec Workbench");const m=r?{model:t.trim(),max_tokens:2048,system:l,messages:[{role:"user",content:a}]}:{model:t.trim(),temperature:.2,messages:[{role:"system",content:l},{role:"user",content:a}]},u=await fetch(n,{method:"POST",headers:i,body:JSON.stringify(m)});if(!u.ok){let P=`HTTP ${u.status}`;try{const p=await u.json(),h=((v=p==null?void 0:p.error)==null?void 0:v.message)||(p==null?void 0:p.message);typeof h=="string"&&h&&(P=`HTTP ${u.status} — ${h.slice(0,260)}`)}catch{}throw new Error(`O provedor recusou a chamada (${P}). Confira chave, modelo e política CORS do endpoint.`)}const s=await u.json(),f=r?($=(y=s==null?void 0:s.content)==null?void 0:y[0])==null?void 0:$.text:(w=(A=(g=s==null?void 0:s.choices)==null?void 0:g[0])==null?void 0:A.message)==null?void 0:w.content;if(typeof f!="string"||!f.trim())throw new Error("O provedor retornou resposta sem conteúdo textual.");const d=s==null?void 0:s.usage,E=d&&typeof d.total_tokens=="number"?`${d.prompt_tokens??"?"} entrada · ${d.completion_tokens??"?"} saída · ${d.total_tokens} total`:d&&typeof d.input_tokens=="number"?`${d.input_tokens} entrada · ${d.output_tokens??"?"} saída`:void 0;return{content:f,modelUsed:(s==null?void 0:s.model)||t,usage:E}}async function O(o){const e=performance.now();try{const t=await k({...o,systemPrompt:"Responda apenas com OK.",userPrompt:"Ping de verificação."});return{ok:!0,latencyMs:Math.round(performance.now()-e),message:`Conectado (${t.modelUsed})`}}catch(t){return{ok:!1,latencyMs:Math.round(performance.now()-e),message:t instanceof Error?t.message:"Falha na conexão"}}}export{S as K,C as a,z as b,x as f,k as r,O as t};

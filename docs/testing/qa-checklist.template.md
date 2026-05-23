# Checklist De QA — <feature>

> Antes de declarar pronto. Marque o que se aplica. Para itens que não
> se aplicam, escreva "n/a" no lugar de deletar — assim quem lê depois
> sabe que foi considerado.

---

## Funcionalidade

- [ ] Caminho feliz funciona com dados realistas
- [ ] Cenários alternativos funcionam
- [ ] Edge cases tratados (ver plano de testes)
- [ ] Sem efeito colateral em outras áreas

## Estados Da UI

- [ ] **Vazio**: mensagem útil + CTA orientativo (não só "sem dados")
- [ ] **Loading**: indicador visível para operações > 1s
- [ ] **Erro**: mensagem acionável (não só "erro inesperado") + opção de retry quando aplicável
- [ ] **Sucesso**: feedback claro (toast/mensagem) confirmando a ação

## Formulários

- [ ] Validação inline em campos obrigatórios
- [ ] Mensagens de erro vinculadas ao campo (`aria-describedby`)
- [ ] Defaults sensíveis (ex.: data de hoje, último valor usado)
- [ ] Submit duplo (double-click) não cria registro duplicado
- [ ] Cancelar/voltar não perde dados sem avisar

## Validações De Negócio

- [ ] Limites superiores e inferiores
- [ ] Tipos esperados (números, datas, e-mails)
- [ ] Restrições de unicidade testadas (ex.: e-mail duplicado)
- [ ] Permissões: usuário sem perfil X não consegue

## Acessibilidade Básica

- [ ] Navegação por teclado (Tab/Shift+Tab segue ordem lógica)
- [ ] Foco visível em todos os controles interativos
- [ ] Contraste suficiente em texto e elementos interativos
- [ ] Não depende exclusivamente de cor para transmitir informação
- [ ] Imagens não decorativas têm `alt`
- [ ] Labels associados aos campos (`<label for>` ou `aria-label`)

## Responsividade

- [ ] Desktop (≥1280px) ok
- [ ] Tablet (~768px) ok
- [ ] Mobile (~375px) ok
- [ ] Sem scroll horizontal indevido
- [ ] Toques confortáveis em mobile (alvos ≥44×44px)

## Performance Perceptível

- [ ] Sem regressão visível em tempo de carregamento
- [ ] Sem "jank" visual durante interações
- [ ] Imagens otimizadas (formato adequado, tamanho compatível)

## Regressão Em Áreas Adjacentes

- [ ] `npm run test:e2e` verde
- [ ] Validei manualmente as 2-3 áreas vizinhas mais prováveis de quebrar
- [ ] Sem migration ou config externa nova que dependa de orquestração

## Microcopy

- [ ] Textos no idioma do usuário (sem jargão interno da empresa)
- [ ] CTAs específicos ("Salvar pedido" > "Salvar")
- [ ] Mensagens de erro descrevem causa + ação possível
- [ ] Sem placeholders esquecidos ("Lorem ipsum", "TODO", "FIXME")

## Confiança Geral

- [ ] A tela passa segurança ao usar
- [ ] Estado é previsível após cada ação
- [ ] Sem comportamento misterioso ou inconsistente entre fluxos
